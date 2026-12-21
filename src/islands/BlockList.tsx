import { h, Fragment } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Block, Board } from "../data/models";
import { getBoard, reorderBlock } from "../data/storage";
import NoteBlock from "./NoteBlock";
import TodoBlock from "./TodoBlock";
import MediaBlock from "./MediaBlock";
import EventBlock from "./EventBlock";
import CodeBlock from "./CodeBlock";
import PickPlaceReorder, {
  pickPlaceItemClass,
  pickedReorderStyle,
} from "../components/PickPlaceReorder";
import { BlockReorderContext } from "../components/blockReorderContext";

type BlockComponentProps = {
  boardId: string;
  first: boolean;
  last: boolean;
};

const BLOCK_TYPE_LABELS: Record<Block["type"], string> = {
  note: "Note block",
  todo: "To-do list",
  media: "Media block",
  event: "Event block",
  code: "Code block",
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
  const [board, setBoard] = useState<Board>();
  const listRef = useRef<HTMLDivElement>(null);
  const revision = sharedSignal("muninn:boardRevision", 0);

  useEffect(() => {
    if (!resolvedBoardId) return;
    getBoard(resolvedBoardId).then(setBoard);
  }, [resolvedBoardId, revision.value]);

  async function placeBlock(id: string, targetIndex: number) {
    const updated = await reorderBlock(resolvedBoardId, id, targetIndex);
    if (updated) setBoard(updated);
  }

  if (!resolvedBoardId)
    return <p class="empty-state">No board selected. Choose a board from the board list.</p>;
  if (!board) return <p class="empty-state">Loading blocks...</p>;

  if (board.blocks.length === 0) {
    return <p class="empty-state">No blocks yet. Add one above to get started.</p>;
  }

  return (
    <PickPlaceReorder
      scope={`blocks:${resolvedBoardId}`}
      label="Block reordering"
      itemCount={board.blocks.length}
      resetKey={revision.value}
      onPlace={placeBlock}
    >
      {(reorder) => (
        <BlockReorderContext.Provider
          value={{
            pickedId: reorder.pickedId,
            disabled: reorder.disabled,
            onPick: (id, trigger) => {
              const block = board.blocks.find((item) => item.id === id);
              if (listRef.current && block) {
                reorder.pick(id, trigger, listRef.current, BLOCK_TYPE_LABELS[block.type]);
              }
            },
          }}
        >
          <div
            class={`block-list${reorder.picked ? " is-reordering" : ""}`}
            ref={listRef}
            inert={reorder.picked ? true : undefined}
          >
            {board.blocks.map((block, index) => {
              const picked = reorder.picked;
              const isPicked = picked?.id === block.id;
              const props = {
                boardId: resolvedBoardId,
                first: index === 0,
                last: index === board.blocks.length - 1,
              };
              return (
                <Fragment key={block.id}>
                  {isPicked && picked && (
                    <div
                      data-reorder-placeholder={block.id}
                      class="pick-place-placeholder block-reorder-placeholder"
                      style={{ height: `${picked.placeholderHeight}px` }}
                      aria-hidden="true"
                    />
                  )}
                  <div
                    data-block-id={block.id}
                    data-reorder-id={block.id}
                    class={pickPlaceItemClass(
                      "block-reorder-item pick-place-item",
                      picked,
                      index,
                      block.id,
                    )}
                    style={isPicked && picked ? pickedReorderStyle(picked) : undefined}
                  >
                    {renderBlock(block, props)}
                  </div>
                </Fragment>
              );
            })}
          </div>
        </BlockReorderContext.Provider>
      )}
    </PickPlaceReorder>
  );
}
