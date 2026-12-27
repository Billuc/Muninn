import { h, Fragment } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import { createId, boardDeletionMessage, getBoard, getBoards } from "../data/storage";
import { collectTags } from "../data/tags";
import type { Block, Board } from "../data/models";
import { localTimeZone } from "../data/recurrence";
import { BLOCK_TYPE_ADD_ICONS } from "../data/blockPresentation";
import useBoardService from "../components/useBoardService";
import { boardService } from "../services/boardService";
import BlockReorderDialog from "../components/BlockReorderDialog";
import BoardEditDialog from "../components/BoardEditDialog";
import Icon from "../components/Icon";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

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
  const [loadedBoardId, setLoadedBoardId] = useState<string | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [allTags, setAllTags] = useState<string[]>([]);
  const revision = sharedSignal("muninn:boardRevision", 0);
  const activity = sharedSignal("muninn:reorderActivity", "");
  const { page } = useUtilsContext();
  const service = useBoardService(resolvedBoardId);
  const reorderScope = `blocks:${resolvedBoardId}`;
  const externalReorder = activity.value !== "" && activity.value !== reorderScope;

  useEffect(() => {
    if (!resolvedBoardId) {
      setLoadedBoardId("");
      return;
    }
    let active = true;
    getBoard(resolvedBoardId)
      .then((value) => {
        if (!active) return;
        setBoard(value);
        setLoadedBoardId(resolvedBoardId);
      })
      .catch(() => {
        if (!active) return;
        setLoadedBoardId(resolvedBoardId);
        showToast("Could not load board actions. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [resolvedBoardId, revision.value]);

  useEffect(() => {
    let active = true;
    getBoards()
      .then((boards) => {
        if (active) setAllTags(collectTags(boards));
      })
      .catch(() => {
        // Suggestions are optional; the editor still accepts free-form tags.
      });
    return () => {
      active = false;
    };
  }, [revision.value]);

  if (resolvedBoardId !== loadedBoardId) {
    return (
      <SkeletonLoader count={9} variant="action" class="action-bar" label="Loading board actions" />
    );
  }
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

  async function placeBlock(id: string, targetIndex: number) {
    const updated = await service.reorderBlock(id, targetIndex);
    if (!updated) throw new Error("The block order could not be saved.");
    setBoard(updated);
  }

  async function saveEdit(title: string, tags: string[]) {
    if (!board) return;
    let updated = board;
    if (title !== board.title) {
      updated = (await service.updateBoardMeta(title)) ?? updated;
    }
    if (JSON.stringify(tags) !== JSON.stringify(board.tags)) {
      updated = (await service.setTags(tags)) ?? updated;
    }
    setBoard(updated);
    setEditing(false);
  }

  return (
    <Fragment>
      <nav class="action-bar" aria-label="Board actions">
        <div class="action-bar-group">
          <button
            type="button"
            class="action-bar-button"
            aria-label="Edit board"
            title="Edit board"
            disabled={!board}
            onClick={() => setEditing(true)}
          >
            <span class="action-bar-icon">
              <Icon name="pencil" />
            </span>
            <span class="action-bar-label">Edit</span>
          </button>
          <button
            type="button"
            class={`action-bar-button${board?.favorite ? " is-active" : ""}`}
            aria-label={board?.favorite ? "Unfavorite board" : "Favorite board"}
            title={board?.favorite ? "Unfavorite" : "Favorite"}
            disabled={!board}
            onClick={toggleFavorite}
          >
            <span class="action-bar-icon">
              <Icon name={board?.favorite ? "star-filled" : "star"} />
            </span>
            <span class="action-bar-label">Favorite</span>
          </button>
          <button
            type="button"
            class="action-bar-button action-bar-danger"
            aria-label="Delete board"
            title="Delete board"
            disabled={!board}
            onClick={remove}
          >
            <span class="action-bar-icon">
              <Icon name="trash" />
            </span>
            <span class="action-bar-label">Delete</span>
          </button>
          <button
            type="button"
            class="action-bar-button"
            aria-label="Reorder blocks"
            title="Reorder blocks"
            disabled={!board || board.blocks.length === 0 || externalReorder}
            onClick={() => setReorderOpen(true)}
          >
            <span class="action-bar-icon">
              <Icon name="arrow-up-down" />
            </span>
            <span class="action-bar-label">Reorder</span>
          </button>
        </div>
        <div class="action-bar-divider" />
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
              <span class="action-bar-icon">
                <Icon name={BLOCK_TYPE_ADD_ICONS[type]} />
              </span>
              <span class="action-bar-label">{label}</span>
            </button>
          ))}
        </div>
      </nav>
      {reorderOpen && board && board.blocks.length > 0 && (
        <BlockReorderDialog
          blocks={board.blocks}
          initialBlockId={board.blocks[0].id}
          scope={reorderScope}
          disabled={externalReorder}
          onClose={() => setReorderOpen(false)}
          onReorder={placeBlock}
        />
      )}
      {editing && board && (
        <BoardEditDialog
          initialTitle={board.title}
          initialTags={board.tags}
          suggestions={allTags}
          onSave={saveEdit}
          onClose={() => setEditing(false)}
        />
      )}
    </Fragment>
  );
}
