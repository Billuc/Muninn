import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { TodoBlock as TodoBlockData, TodoItem } from "../data/models";
import { createId, updateBlock } from "../data/storage";
import {
  completedCount,
  reorderTodos,
  todoEmptyText,
  visibleTodos,
  withoutCompleted,
} from "../data/todos";
import BlockActions from "./BlockActions";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import PickPlaceReorder from "../components/PickPlaceReorder";
import TodoItemRow from "../components/TodoItemRow";

type TodoBlockProps = {
  boardId: string;
  block: TodoBlockData;
  first: boolean;
  last: boolean;
};

export default function TodoBlock({ boardId, block, first, last }: TodoBlockProps) {
  const [items, setItems] = useState(block.items);
  const [hideCompleted, setHideCompleted] = useState(block.hideCompleted ?? false);
  const [text, setText] = useState("");
  const revision = sharedSignal("muninn:boardRevision", 0);

  useEffect(() => {
    setItems(block.items);
    setHideCompleted(block.hideCompleted ?? false);
  }, [block]);

  async function persist(next: { items?: TodoItem[]; hideCompleted?: boolean }) {
    const nextItems = next.items ?? items;
    const nextHide = next.hideCompleted ?? hideCompleted;
    if (next.items) setItems(nextItems);
    if (next.hideCompleted !== undefined) setHideCompleted(next.hideCompleted);
    await updateBlock(boardId, { ...block, items: nextItems, hideCompleted: nextHide });
    revision.value += 1;
  }

  function addItem(event: Event) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    persist({ items: [...items, { id: createId(), text: value, completed: false }] });
    setText("");
  }

  function toggleHideCompleted() {
    persist({ hideCompleted: !hideCompleted });
  }

  function clearCompleted() {
    const checked = completedCount(items);
    if (!checked) return;
    const label = checked === 1 ? "1 checked item" : `${checked} checked items`;
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    persist({ items: withoutCompleted(items) });
  }

  function changeItem(next: TodoItem) {
    persist({ items: items.map((item) => (item.id === next.id ? next : item)) });
  }

  function removeItem(id: string) {
    persist({ items: items.filter((item) => item.id !== id) });
  }

  async function placeTodo(id: string, targetIndex: number) {
    await persist({ items: reorderTodos(items, hideCompleted, id, targetIndex) });
  }

  const shown = visibleTodos(items, hideCompleted);

  return (
    <PickPlaceReorder
      scope={`todo:${boardId}:${block.id}`}
      label="To-do item reordering"
      itemCount={shown.length}
      resetKey={block}
      onPlace={placeTodo}
    >
      {(reorder) => {
        const controlsDisabled = reorder.disabled || reorder.picked !== null;
        return (
          <article class="card block-card">
            <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
            <form class="row" onSubmit={addItem}>
              <Input
                ariaLabel="To-do item"
                placeholder="New to-do"
                value={text}
                disabled={controlsDisabled}
                onInput={(event) => setText((event.target as HTMLInputElement).value)}
              />
              <Button type="submit" variant="primary" size="sm" disabled={controlsDisabled}>
                Add
              </Button>
            </form>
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
              <ul
                class={`todo-list${reorder.picked ? " is-reordering" : ""}`}
                inert={reorder.picked ? true : undefined}
              >
                {shown.map((item, index) => (
                  <TodoItemRow
                    key={item.id}
                    item={item}
                    index={index}
                    reorder={reorder}
                    onChange={changeItem}
                    onRemove={removeItem}
                  />
                ))}
              </ul>
            )}
          </article>
        );
      }}
    </PickPlaceReorder>
  );
}
