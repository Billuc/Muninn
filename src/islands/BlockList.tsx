import { h, Fragment } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Block, Board } from "../data/models";
import { getBoard } from "../data/storage";
import { reorderRequest } from "../data/boardSignals";
import useBoardService from "../components/useBoardService";
import NoteBlock from "./NoteBlock";
import TodoBlock from "./TodoBlock";
import MediaBlock from "./MediaBlock";
import EventBlock from "./EventBlock";
import CodeBlock from "./CodeBlock";
import BlockReorderDialog from "../components/BlockReorderDialog";
import { BlockReorderContext } from "../components/blockReorderContext";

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
  const [reorderId, setReorderId] = useState<string | null>(null);
  const revision = sharedSignal("muninn:boardRevision", 0);
  const activity = sharedSignal("muninn:reorderActivity", "");
  const service = useBoardService(resolvedBoardId);
  const reorderScope = `blocks:${resolvedBoardId}`;
  const externalReorder = activity.value !== "" && activity.value !== reorderScope;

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

  useEffect(() => {
    if (reorderRequest.value === 0 || !board || board.blocks.length === 0) return;
    setReorderId(board.blocks[0].id);
  }, [reorderRequest.value]);

  async function placeBlock(id: string, targetIndex: number) {
    const updated = await service.reorderBlock(id, targetIndex);
    if (!updated) throw new Error("The block order could not be saved.");
    setBoard(updated);
  }

  function closeReorder() {
    const id = reorderId;
    if (activity.value === reorderScope) activity.value = "";
    setReorderId(null);
    if (!id) return;
    requestAnimationFrame(() => {
      const block = Array.from(document.querySelectorAll<HTMLElement>("[data-block-id]")).find(
        (element) => element.dataset.blockId === id,
      );
      block
        ?.querySelector<HTMLButtonElement>(".block-reorder-open")
        ?.focus({ preventScroll: true });
    });
  }

  if (!resolvedBoardId)
    return <p class="empty-state">No board selected. Choose a board from the board list.</p>;
  if (!board) return <p class="empty-state">Loading blocks...</p>;

  if (board.blocks.length === 0) {
    return <p class="empty-state">No blocks yet. Add one above to get started.</p>;
  }

  return (
    <Fragment>
      <BlockReorderContext.Provider
        value={{
          disabled: reorderId !== null || externalReorder,
          onOpenReorder: setReorderId,
        }}
      >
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
      </BlockReorderContext.Provider>
      {reorderId && (
        <BlockReorderDialog
          blocks={board.blocks}
          initialBlockId={reorderId}
          scope={reorderScope}
          disabled={externalReorder}
          onClose={closeReorder}
          onReorder={placeBlock}
        />
      )}
    </Fragment>
  );
}
