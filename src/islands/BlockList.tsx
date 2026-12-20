import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Board } from "../data/models";
import { getBoard } from "../data/storage";
import NoteBlock from "./NoteBlock";
import TodoBlock from "./TodoBlock";
import MediaBlock from "./MediaBlock";
import EventBlock from "./EventBlock";
import CodeBlock from "./CodeBlock";

export default function BlockList({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [board, setBoard] = useState<Board>();
  const revision = sharedSignal("muninn:boardRevision", 0);

  useEffect(() => {
    if (!resolvedBoardId) return;
    getBoard(resolvedBoardId).then(setBoard);
  }, [resolvedBoardId, revision.value]);

  if (!resolvedBoardId)
    return <p class="empty-state">No board selected. Choose a board from the board list.</p>;
  if (!board) return <p class="empty-state">Loading blocks...</p>;

  if (board.blocks.length === 0) {
    return <p class="empty-state">No blocks yet. Add one above to get started.</p>;
  }

  return (
    <div class="block-list">
      {board.blocks.map((block, index) => {
        const props = {
          boardId: resolvedBoardId,
          first: index === 0,
          last: index === board.blocks.length - 1,
        };
        if (block.type === "note") {
          return <NoteBlock key={block.id} {...props} block={block} />;
        }
        if (block.type === "todo") {
          return <TodoBlock key={block.id} {...props} block={block} />;
        }
        if (block.type === "event") {
          return <EventBlock key={block.id} {...props} block={block} />;
        }
        if (block.type === "code") {
          return <CodeBlock key={block.id} {...props} block={block} />;
        }
        return <MediaBlock key={block.id} {...props} block={block} />;
      })}
    </div>
  );
}
