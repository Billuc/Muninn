import { h } from "preact";
import { useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { TodoBlock as TodoBlockData, TodoItem } from "../data/models";
import { createId } from "../data/storage";
import useBoardService from "../components/useBoardService";
import {
  completedCount,
  patchTodoText,
  reorderTodos,
  todoEmptyText,
  visibleTodos,
  withoutCompleted,
} from "../data/todos";
import BlockHeader from "./BlockHeader";
import Input from "../components/ui/Input";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";
import TodoDragList from "../components/TodoDragList";

type TodoBlockProps = {
  boardId: string;
  block: TodoBlockData;
};

export default function TodoBlock({ boardId, block }: TodoBlockProps) {
  const [items, setItems] = useState(block.items);
  const itemsRef = useRef(items);
  const [hideCompleted, setHideCompleted] = useState(block.hideCompleted ?? false);
  const hideCompletedRef = useRef(hideCompleted);
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const activity = sharedSignal("muninn:reorderActivity", "");
  const service = useBoardService(boardId);
  const scope = `todo:${boardId}:${block.id}`;
  const reorderDisabled = activity.value !== "" && activity.value !== scope;
  const controlsDisabled = reorderDisabled || dragging;

  function updateItems(next: TodoItem[]) {
    itemsRef.current = next;
    setItems(next);
  }

  function updateHideCompleted(next: boolean) {
    hideCompletedRef.current = next;
    setHideCompleted(next);
  }

  async function persist(next: { items?: TodoItem[]; hideCompleted?: boolean }) {
    const nextItems = next.items ?? itemsRef.current;
    const nextHide = next.hideCompleted ?? hideCompletedRef.current;
    updateItems(nextItems);
    updateHideCompleted(nextHide);
    return service.patchBlock(block.id, (current) =>
      current.type === "todo" ? { ...current, items: nextItems, hideCompleted: nextHide } : current,
    );
  }

  function submitNewItem(): boolean {
    const value = text.trim();
    if (!value) return false;
    persist({ items: [...itemsRef.current, { id: createId(), text: value, completed: false }] });
    setText("");
    return true;
  }

  function addItem(event: Event) {
    event.preventDefault();
    submitNewItem();
  }

  function handleAddKeyDown(event: KeyboardEvent) {
    if (event.key !== "Tab" || !text.trim()) return;
    event.preventDefault();
    submitNewItem();
    (event.target as HTMLInputElement).focus();
  }

  function toggleHideCompleted() {
    persist({ hideCompleted: !hideCompletedRef.current });
  }

  function clearCompleted() {
    const current = itemsRef.current;
    const checked = completedCount(current);
    if (!checked) return;
    const label = checked === 1 ? "1 checked item" : `${checked} checked items`;
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    persist({ items: withoutCompleted(current) });
  }

  function changeItem(next: TodoItem) {
    persist({
      items: itemsRef.current.map((item) =>
        item.id === next.id ? { ...item, completed: next.completed } : item,
      ),
    });
  }

  function changeText(next: TodoItem) {
    updateItems(
      itemsRef.current.map((item) => (item.id === next.id ? { ...item, text: next.text } : item)),
    );
    service.schedule(
      `todo:${block.id}:${next.id}`,
      (board) => patchTodoText(board, block.id, next.id, next.text),
      { blockId: block.id, blockType: block.type },
    );
  }

  function flushText() {
    void service.flush();
  }

  function removeItem(id: string) {
    persist({ items: itemsRef.current.filter((item) => item.id !== id) });
  }

  async function reorderTodo(id: string, targetIndex: number) {
    const updated = await persist({
      items: reorderTodos(itemsRef.current, hideCompletedRef.current, id, targetIndex),
    });
    if (!updated) throw new Error("The to-do order could not be saved.");
  }

  const shown = visibleTodos(items, hideCompleted);

  return (
    <article class="card block-card">
      <BlockHeader
        boardId={boardId}
        block={block}
        actions={
          <IconButton
            label={hideCompleted ? "Show checked" : "Hide checked"}
            title={hideCompleted ? "Show checked" : "Hide checked"}
            size="sm"
            class={`block-header-action${hideCompleted ? " is-active" : ""}`}
            disabled={controlsDisabled}
            onClick={toggleHideCompleted}
          >
            <Icon name={hideCompleted ? "eye-off" : "eye"} />
            <span class="block-header-action-label">
              {hideCompleted ? "Show checked" : "Hide checked"}
            </span>
          </IconButton>
        }
        menuItems={[
          {
            label: "Clear checked",
            icon: "check-check",
            danger: true,
            disabled: controlsDisabled || completedCount(items) === 0,
            onSelect: clearCompleted,
          },
        ]}
      />
      {shown.length === 0 ? (
        <p class="todo-empty">{todoEmptyText(items, hideCompleted)}</p>
      ) : (
        <TodoDragList
          items={shown}
          scope={scope}
          disabled={reorderDisabled}
          onDraggingChange={setDragging}
          onReorder={reorderTodo}
          onChange={changeItem}
          onTextChange={changeText}
          onFlush={flushText}
          onRemove={removeItem}
        />
      )}
      <form class="todo-add-row" onSubmit={addItem}>
        <button
          type="submit"
          class="todo-add-button"
          aria-label="Add to-do"
          disabled={controlsDisabled}
        >
          <Icon name="plus" />
        </button>
        <Input
          ariaLabel="To-do item"
          placeholder="New to-do"
          value={text}
          disabled={controlsDisabled}
          onInput={(event) => setText((event.target as HTMLInputElement).value)}
          onKeyDown={handleAddKeyDown}
        />
      </form>
    </article>
  );
}
