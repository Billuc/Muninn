import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Block, Board } from "../data/models";
import { getBoard } from "../data/storage";
import NoteBlock from "./NoteBlock";
import TodoBlock from "./TodoBlock";
import MediaBlock from "./MediaBlock";
import EventBlock from "./EventBlock";
import CodeBlock from "./CodeBlock";

type BlockComponentProps = {
  boardId: string;
  first: boolean;
  last: boolean;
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
  const highlighted = useRef(false);
  const revision = sharedSignal("muninn:boardRevision", 0);

  useEffect(() => {
    if (!resolvedBoardId) return;
    let active = true;
    getBoard(resolvedBoardId).then((value) => {
      if (active) setBoard(value);
    });
    return () => {
      active = false;
    };
  }, [resolvedBoardId, revision.value]);

  useEffect(() => {
    if (!board || !highlightBlockId || highlighted.current) return;
    highlighted.current = true;
    const element = Array.from(document.querySelectorAll<HTMLElement>("[data-block-id]")).find(
      (candidate) => candidate.dataset.blockId === highlightBlockId,
    );
    if (!element) return;
    element.scrollIntoView({ block: "center" });
    element.classList.add("block-search-hit");
  }, [board, highlightBlockId]);

  if (!resolvedBoardId)
    return <p class="empty-state">No board selected. Choose a board from the board list.</p>;
  if (!board) return <p class="empty-state">Loading blocks...</p>;

  if (board.blocks.length === 0) {
    return <p class="empty-state">No blocks yet. Add one above to get started.</p>;
  }

  return (
    <div class="block-list">
      {board.blocks.map((block, index) => (
        <div key={block.id} data-block-id={block.id} class="block-reorder-item">
          {renderBlock(block, {
            boardId: resolvedBoardId,
            first: index === 0,
            last: index === board.blocks.length - 1,
          })}
        </div>
      ))}
    </div>
  );
}
