import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { createId, getBoard, saveBoard } from "../data/storage";
import type { Block } from "../data/models";
import { localTimeZone } from "../data/recurrence";

type BlockType = "note" | "todo" | "media" | "event" | "code";

const BLOCK_TYPES: { type: BlockType; label: string; icon: string }[] = [
  { type: "note", label: "Note", icon: "✎" },
  { type: "todo", label: "To-do list", icon: "☑" },
  { type: "media", label: "Media", icon: "▧" },
  { type: "event", label: "Event", icon: "▦" },
  { type: "code", label: "Code", icon: "</>" },
];

function createBlock(type: BlockType): Block {
  const id = createId();
  if (type === "todo") return { id, type: "todo", items: [] };
  if (type === "media") return { id, type: "media", mediaIds: [] };
  if (type === "code") return { id, type: "code", language: "plain", code: "" };
  if (type === "event") {
    return {
      id,
      type: "event",
      title: "",
      startsAt: new Date().toISOString(),
      timeZone: localTimeZone(),
      durationMinutes: 60,
      recurrence: null,
    };
  }
  return { id, type: "note", text: "" };
}

export default function AddBlockFab({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [open, setOpen] = useState(false);
  const revision = sharedSignal("muninn:boardRevision", 0);

  if (!resolvedBoardId) return null;

  async function add(type: BlockType) {
    const board = await getBoard(resolvedBoardId);
    if (!board) return;
    await saveBoard({ ...board, blocks: [...board.blocks, createBlock(type)] });
    revision.value += 1;
    setOpen(false);
  }

  return (
    <div class={`fab-container${open ? " is-open" : ""}`}>
      {open ? (
        <div class="fab-menu">
          {BLOCK_TYPES.map(({ type, label, icon }) => (
            <button key={type} type="button" class="fab-menu-item" onClick={() => add(type)}>
              <span class="fab-menu-icon">{icon}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>
      ) : null}
      <button
        type="button"
        class="fab-button"
        aria-label={open ? "Close add block menu" : "Add a block"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "×" : "+"}
      </button>
    </div>
  );
}
