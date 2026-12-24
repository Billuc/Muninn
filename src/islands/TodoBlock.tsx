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
import BlockActions from "./BlockActions";
import BlockTitle from "../components/BlockTitle";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import TodoDragList from "../components/TodoDragList";

type TodoBlockProps = {
  boardId: string;
  block: TodoBlockData;
  first: boolean;
  last: boolean;
};

export default function TodoBlock({ boardId, block, first, last }: TodoBlockProps) {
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
    service.schedule(`todo:${block.id}:${next.id}`, (board) =>
      patchTodoText(board, block.id, next.id, next.text),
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
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
      <BlockTitle boardId={boardId} block={block} />
      <div class="todo-controls">
        <label class="todo-toggle">
          <input
            type="checkbox"
            class="checkbox"
            checked={hideCompleted}
            disabled={controlsDisabled}
            onChange={toggleHideCompleted}
          />
          Hide checked
        </label>
        <Button
          variant="danger"
          size="sm"
          disabled={controlsDisabled || completedCount(items) === 0}
          onClick={clearCompleted}
        >
          Clear checked
        </Button>
      </div>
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
          +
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
