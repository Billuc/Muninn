import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useUtilsContext } from "noxt/runtime";
import { createId, boardDeletionMessage, getBoard } from "../data/storage";
import type { Block, Board } from "../data/models";
import { localTimeZone } from "../data/recurrence";
import { BLOCK_TYPE_ICONS } from "../data/blockPresentation";
import { renameRequest, reorderRequest } from "../data/boardSignals";
import useBoardService from "../components/useBoardService";
import { boardService } from "../services/boardService";

type BlockType = "note" | "todo" | "media" | "event" | "code";

const BLOCK_TYPES: { type: BlockType; label: string }[] = [
  { type: "note", label: "Add note" },
  { type: "todo", label: "Add to-do list" },
  { type: "media", label: "Add media" },
  { type: "event", label: "Add event" },
  { type: "code", label: "Add code" },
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

export default function BoardActionBar({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [board, setBoard] = useState<Board>();
  const { page } = useUtilsContext();
  const service = useBoardService(resolvedBoardId);

  useEffect(() => {
    if (!resolvedBoardId) return;
    let active = true;
    getBoard(resolvedBoardId).then((value) => {
      if (active) setBoard(value);
    });
    return () => {
      active = false;
    };
  }, [resolvedBoardId]);

  if (!resolvedBoardId) return null;

  async function add(type: BlockType) {
    await service.addBlock(createBlock(type));
  }

  async function toggleFavorite() {
    if (!board) return;
    await service.setFavorite(!board.favorite);
    setBoard({ ...board, favorite: !board.favorite });
  }

  async function remove() {
    if (!board) return;
    if (!window.confirm(boardDeletionMessage(board))) return;
    await boardService.deleteBoard(resolvedBoardId);
    window.location.href = page("/boards");
  }

  return (
    <nav class="action-bar" aria-label="Board actions">
      <div class="action-bar-group">
        {BLOCK_TYPES.map(({ type, label }) => (
          <button
            key={type}
            type="button"
            class="action-bar-button"
            aria-label={label}
            title={label}
            onClick={() => add(type)}
          >
            <span class="action-bar-icon">+{BLOCK_TYPE_ICONS[type]}</span>
            <span class="action-bar-label">{label}</span>
          </button>
        ))}
      </div>
      <div class="action-bar-divider" />
      <div class="action-bar-group">
        <button
          type="button"
          class="action-bar-button"
          aria-label="Reorder blocks"
          title="Reorder blocks"
          onClick={() => {
            reorderRequest.value += 1;
          }}
        >
          <span class="action-bar-icon">↕</span>
          <span class="action-bar-label">Reorder</span>
        </button>
        <button
          type="button"
          class="action-bar-button"
          aria-label="Rename board"
          title="Rename board"
          onClick={() => {
            renameRequest.value += 1;
          }}
        >
          <span class="action-bar-icon">✏</span>
          <span class="action-bar-label">Rename</span>
        </button>
        <button
          type="button"
          class={`action-bar-button${board?.favorite ? " is-active" : ""}`}
          aria-label={board?.favorite ? "Unfavorite board" : "Favorite board"}
          title={board?.favorite ? "Unfavorite" : "Favorite"}
          onClick={toggleFavorite}
        >
          <span class="action-bar-icon">{board?.favorite ? "★" : "☆"}</span>
          <span class="action-bar-label">Favorite</span>
        </button>
        <button
          type="button"
          class="action-bar-button action-bar-danger"
          aria-label="Delete board"
          title="Delete board"
          onClick={remove}
        >
          <span class="action-bar-icon">🗑</span>
          <span class="action-bar-label">Delete</span>
        </button>
      </div>
    </nav>
  );
}
