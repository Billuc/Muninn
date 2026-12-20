import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { TodoBlock as TodoBlockData, TodoItem } from "../data/models";
import { createId, updateBlock } from "../data/storage";
import { completedCount, todoEmptyText, visibleTodos, withoutCompleted } from "../data/todos";
import BlockActions from "./BlockActions";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Input from "../components/ui/Input";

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

  const shown = visibleTodos(items, hideCompleted);

  return (
    <article class="card block-card">
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
      <form class="row" onSubmit={addItem}>
        <Input
          ariaLabel="To-do item"
          placeholder="New to-do"
          value={text}
          onInput={(event) => setText((event.target as HTMLInputElement).value)}
        />
        <Button type="submit" variant="primary" size="sm">
          Add
        </Button>
      </form>
      <div class="todo-controls">
        <label class="todo-toggle">
          <input
            type="checkbox"
            class="checkbox"
            checked={hideCompleted}
            onChange={toggleHideCompleted}
          />
          Hide checked
        </label>
        <Button
          variant="danger"
          size="sm"
          disabled={completedCount(items) === 0}
          onClick={clearCompleted}
        >
          Clear checked
        </Button>
      </div>
      {shown.length === 0 ? (
        <p class="todo-empty">{todoEmptyText(items, hideCompleted)}</p>
      ) : (
        <ul class="todo-list">
          {shown.map((item) => (
            <li key={item.id} class={item.completed ? "todo-item-done" : ""}>
              <input
                type="checkbox"
                class="checkbox"
                checked={item.completed}
                onChange={() =>
                  persist({
                    items: items.map((entry) =>
                      entry.id === item.id ? { ...entry, completed: !entry.completed } : entry,
                    ),
                  })
                }
              />
              <Input
                value={item.text}
                class="todo-text"
                onInput={(event) =>
                  persist({
                    items: items.map((entry) =>
                      entry.id === item.id
                        ? { ...entry, text: (event.target as HTMLInputElement).value }
                        : entry,
                    ),
                  })
                }
              />
              <IconButton
                label="Remove to-do"
                size="sm"
                danger
                onClick={() => persist({ items: items.filter((entry) => entry.id !== item.id) })}
              >
                ×
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
