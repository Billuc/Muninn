import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { TodoBlock as TodoBlockData, TodoItem } from "../data/models";
import { createId, updateBlock } from "../data/storage";
import BlockActions from "./BlockActions";

export default function TodoBlock({
  boardId,
  block,
  first,
  last,
}: {
  boardId: string;
  block: TodoBlockData;
  first: boolean;
  last: boolean;
}) {
  const [items, setItems] = useState(block.items);
  const [text, setText] = useState("");
  const revision = sharedSignal("muninn:boardRevision", 0);

  async function persist(nextItems: TodoItem[]) {
    setItems(nextItems);
    await updateBlock(boardId, { ...block, items: nextItems });
    revision.value += 1;
  }

  function addItem(event: Event) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    persist([...items, { id: createId(), text: value, completed: false }]);
    setText("");
  }

  return (
    <article class="card block-card">
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
      <form class="row" onSubmit={addItem}>
        <input
          class="input"
          aria-label="To-do item"
          placeholder="New to-do"
          value={text}
          onInput={(event) => setText((event.target as HTMLInputElement).value)}
        />
        <button class="button" type="submit">Add</button>
      </form>
      <ul class="todo-list">
        {items.map((item) => (
          <li key={item.id}>
            <input
              type="checkbox"
              checked={item.completed}
              onChange={() => persist(items.map((entry) =>
                entry.id === item.id ? { ...entry, completed: !entry.completed } : entry,
              ))}
            />
            <input
              class="input todo-text"
              value={item.text}
              onInput={(event) => persist(items.map((entry) =>
                entry.id === item.id
                  ? { ...entry, text: (event.target as HTMLInputElement).value }
                  : entry,
              ))}
            />
            <button
              class="icon-button icon-button-danger"
              aria-label="Remove to-do"
              onClick={() => persist(items.filter((entry) => entry.id !== item.id))}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </article>
  );
}
