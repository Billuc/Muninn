import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { createId, saveBoard } from "../data/storage";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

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
      <Input
        ariaLabel="Board title"
        placeholder="New board name"
        value={title}
        onInput={(event) => setTitle((event.target as HTMLInputElement).value)}
      />
      <Button type="submit" variant="primary">
        Create board
      </Button>
    </form>
  );
}
