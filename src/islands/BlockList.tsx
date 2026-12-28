import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import useBoardChanges from "../components/useBoardChanges";
import type { Block, Board } from "../data/models";
import { getBoard } from "../data/storage";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";
import NoteBlock from "./NoteBlock";
import TodoBlock from "./TodoBlock";
import MediaBlock from "./MediaBlock";
import EventBlock from "./EventBlock";
import CodeBlock from "./CodeBlock";

type BlockComponentProps = {
  boardId: string;
};

function renderBlock(block: Block, props: BlockComponentProps) {
  if (block.type === "note") return <NoteBlock {...props} block={block} />;
  if (block.type === "todo") return <TodoBlock {...props} block={block} />;
  if (block.type === "event") return <EventBlock {...props} block={block} />;
  if (block.type === "code") return <CodeBlock {...props} block={block} />;
  return <MediaBlock {...props} block={block} />;
}

export default function BlockList({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const highlightBlockId =
    typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("block") ?? "");
  const [board, setBoard] = useState<Board>();
  const [loadedBoardId, setLoadedBoardId] = useState<string | null>(null);
  const highlighted = useRef(false);
  const revision = useBoardChanges(resolvedBoardId, ["content", "structure", "deleted"]);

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
        showToast("Could not load blocks. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [resolvedBoardId, revision]);

  useEffect(() => {
    if (!board || resolvedBoardId !== loadedBoardId || !highlightBlockId || highlighted.current) {
      return;
    }
    highlighted.current = true;
    const element = Array.from(document.querySelectorAll<HTMLElement>("[data-block-id]")).find(
      (candidate) => candidate.dataset.blockId === highlightBlockId,
    );
    if (!element) return;
    element.scrollIntoView({ block: "center" });
    element.classList.add("block-search-hit");
  }, [board, highlightBlockId, loadedBoardId, resolvedBoardId]);

  if (resolvedBoardId !== loadedBoardId) {
    return <SkeletonLoader count={2} variant="block" class="block-list" label="Loading blocks" />;
  }
  if (!resolvedBoardId)
    return <p class="empty-state">No board selected. Choose a board from the board list.</p>;
  if (!board) return <p class="empty-state">Board not found.</p>;

  if (board.blocks.length === 0) {
    return <p class="empty-state">No blocks yet. Add one above to get started.</p>;
  }

  return (
    <div class="block-list">
      {board.blocks.map((block) => (
        <div key={block.id} data-block-id={block.id} class="block-reorder-item">
          {renderBlock(block, { boardId: resolvedBoardId })}
        </div>
      ))}
    </div>
  );
}
