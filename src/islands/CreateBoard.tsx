import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { createId, saveBoard } from "../data/storage";

export default function CreateBoard() {
  const [title, setTitle] = useState("");
  const boardsRevision = sharedSignal("muninn:boardsRevision", 0);

  async function submit(event: Event) {
    event.preventDefault();
    const name = title.trim();
    if (!name) return;
    const now = Date.now();
    await saveBoard({
      id: createId(),
      title: name,
      blocks: [],
      createdAt: now,
      updatedAt: now,
      favorite: false,
    });
    setTitle("");
    boardsRevision.value += 1;
  }

  return (
    <form class="row" onSubmit={submit}>
      <input
        class="input"
        aria-label="Board title"
        placeholder="New board"
        value={title}
        onInput={(event) => setTitle((event.target as HTMLInputElement).value)}
      />
      <button class="button" type="submit">
        Create board
      </button>
    </form>
  );
}
