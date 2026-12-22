import { h } from "preact";
import { useState } from "preact/hooks";
import { createId } from "../data/storage";
import { boardRepository } from "../data/boardRepository";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";

export default function CreateBoard() {
  const [title, setTitle] = useState("");

  async function submit(event: Event) {
    event.preventDefault();
    const name = title.trim();
    if (!name) return;
    const now = Date.now();
    const created = await boardRepository.createBoard({
      id: createId(),
      title: name,
      blocks: [],
      createdAt: now,
      favorite: false,
    });
    if (created) setTitle("");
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
