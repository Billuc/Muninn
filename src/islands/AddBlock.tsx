import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { createId, getBoard, saveBoard } from "../data/storage";
import type { Block } from "../data/models";
import { localTimeZone } from "../data/recurrence";
import Button from "../components/ui/Button";

export default function AddBlock({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [type, setType] = useState<"note" | "todo" | "media" | "event">("note");
  const revision = sharedSignal("muninn:boardRevision", 0);

  async function add() {
    if (!resolvedBoardId) return;
    const board = await getBoard(resolvedBoardId);
    if (!board) return;
    let block: Block;
    if (type === "todo") {
      block = { id: createId(), type: "todo", items: [] };
    } else if (type === "media") {
      block = { id: createId(), type: "media", mediaIds: [] };
    } else if (type === "event") {
      block = {
        id: createId(),
        type: "event",
        title: "",
        startsAt: new Date().toISOString(),
        timeZone: localTimeZone(),
        durationMinutes: 60,
        recurrence: null,
      };
    } else {
      block = { id: createId(), type: "note", text: "" };
    }

    await saveBoard({ ...board, blocks: [...board.blocks, block] });
    revision.value += 1;
  }

  return (
    <div class="row" style={{ marginBottom: "var(--space-4)" }}>
      <select
        class="input"
        style={{ width: "auto" }}
        value={type}
        onChange={(event) => setType((event.target as HTMLSelectElement).value as typeof type)}
      >
        <option value="note">Note</option>
        <option value="todo">To-do list</option>
        <option value="media">Media</option>
        <option value="event">Event</option>
      </select>
      <Button variant="primary" onClick={add}>
        Add block
      </Button>
    </div>
  );
}
