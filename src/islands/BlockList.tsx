import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Block, Board } from "../data/models";
import { getBoard, reorderBlock } from "../data/storage";
import { advanceReorderTarget, moveReorderTarget, reorderScrollBoundary } from "../data/blockOrder";
import NoteBlock from "./NoteBlock";
import TodoBlock from "./TodoBlock";
import MediaBlock from "./MediaBlock";
import EventBlock from "./EventBlock";
import CodeBlock from "./CodeBlock";
import BlockReorderToolbar from "../components/BlockReorderToolbar";
import { BlockReorderContext } from "../components/blockReorderContext";

type PickedBlock = {
  id: string;
  originalIndex: number;
  targetIndex: number;
  top: number;
  left: number;
  width: number;
  height: number;
  placeholderHeight: number;
};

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

function createPickedBlock(
  blockId: string,
  list: HTMLDivElement,
  blocks: Block[],
): PickedBlock | null {
  const items = Array.from(list.querySelectorAll<HTMLElement>("[data-block-id]"));
  const item = items.find((element) => element.dataset.blockId === blockId);
  if (!item) return null;
  const rect = item.getBoundingClientRect();
  const height = Math.min(rect.height, Math.max(160, window.innerHeight - 180));
  const top = Math.max(16, Math.min(rect.top, window.innerHeight - height - 160));
  const originalIndex = blocks.findIndex((block) => block.id === blockId);
  if (originalIndex < 0) return null;
  return {
    id: blockId,
    originalIndex,
    targetIndex: originalIndex,
    top,
    left: rect.left,
    width: rect.width,
    height,
    placeholderHeight: rect.height,
  };
}

function reorderItemClass(picked: PickedBlock | null, index: number, blockId: string) {
  const classes = ["block-reorder-item"];
  if (!picked) return classes.join(" ");
  if (picked.id === blockId) classes.push("is-picked");
  if (index === picked.targetIndex && picked.targetIndex !== picked.originalIndex) {
    classes.push(picked.targetIndex < picked.originalIndex ? "is-drop-before" : "is-drop-after");
  }
  return classes.join(" ");
}

function targetAfterScroll(
  current: PickedBlock,
  scroll: { lastY: number; remainder: number },
  itemCount: number,
): number {
  const scrollY = window.scrollY;
  const delta = scrollY - scroll.lastY;
  scroll.lastY = scrollY;
  if (!delta) return current.targetIndex;
  const maxScrollY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const boundary = reorderScrollBoundary(scrollY, maxScrollY, delta);
  const next = advanceReorderTarget(
    { targetIndex: current.targetIndex, remainder: scroll.remainder },
    itemCount,
    delta,
    boundary,
  );
  scroll.remainder = next.remainder;
  return next.targetIndex;
}

export default function BlockList({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [board, setBoard] = useState<Board>();
  const [picked, setPicked] = useState<PickedBlock | null>(null);
  const [placing, setPlacing] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const pickedRef = useRef<PickedBlock | null>(null);
  const scrollRef = useRef({ lastY: 0, remainder: 0 });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const hadPickedRef = useRef(false);
  const revision = sharedSignal("muninn:boardRevision", 0);
  const pickedId = picked?.id ?? null;
  const blockCount = board?.blocks.length ?? 0;

  useEffect(() => {
    if (!resolvedBoardId) return;
    getBoard(resolvedBoardId).then((value) => {
      setBoard(value);
      if (pickedRef.current) clearReorder();
    });
  }, [resolvedBoardId, revision.value]);

  useEffect(() => {
    if (!pickedId || placing) return;
    let frame = 0;
    const updateTarget = () => {
      frame = 0;
      const current = pickedRef.current;
      if (!current) return;
      const targetIndex = targetAfterScroll(current, scrollRef.current, blockCount);
      if (targetIndex === current.targetIndex) return;
      const next = { ...current, targetIndex };
      pickedRef.current = next;
      setPicked(next);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(updateTarget);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pickedId, placing, blockCount]);

  useEffect(() => {
    if (!pickedId) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        cancelReorder();
      }
      const interactive =
        event.target instanceof HTMLElement &&
        event.target.closest("button, a, input, textarea, select");
      if (event.key === "Enter" && !interactive) {
        event.preventDefault();
        void placePickedBlock();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pickedId, picked?.targetIndex, placing, resolvedBoardId]);

  useEffect(() => {
    if (pickedId) {
      hadPickedRef.current = true;
      return;
    }
    if (!hadPickedRef.current) return;
    hadPickedRef.current = false;
    triggerRef.current?.focus({ preventScroll: true });
    triggerRef.current = null;
  }, [pickedId]);

  function pickBlock(blockId: string, trigger: HTMLButtonElement) {
    if (picked || !board || !listRef.current) return;
    const next = createPickedBlock(blockId, listRef.current, board.blocks);
    if (!next) return;
    triggerRef.current = trigger;
    pickedRef.current = next;
    scrollRef.current = { lastY: window.scrollY, remainder: 0 };
    setPicked(next);
  }

  function clearReorder() {
    pickedRef.current = null;
    scrollRef.current.remainder = 0;
    setPicked(null);
  }

  function cancelReorder() {
    if (!placing) clearReorder();
  }

  function moveTarget(direction: -1 | 1) {
    const current = pickedRef.current;
    if (!current || placing) return;
    const targetIndex = moveReorderTarget(current.targetIndex, blockCount, direction);
    if (targetIndex === current.targetIndex) return;
    const next = { ...current, targetIndex };
    scrollRef.current.remainder = 0;
    pickedRef.current = next;
    setPicked(next);
  }

  async function placePickedBlock() {
    const current = pickedRef.current;
    if (!current || placing) return;
    setPlacing(true);
    try {
      const updated = await reorderBlock(resolvedBoardId, current.id, current.targetIndex);
      if (updated) {
        setBoard(updated);
        if (pickedRef.current?.id === current.id) clearReorder();
      }
    } finally {
      setPlacing(false);
    }
  }

  if (!resolvedBoardId)
    return <p class="empty-state">No board selected. Choose a board from the board list.</p>;
  if (!board) return <p class="empty-state">Loading blocks...</p>;

  if (board.blocks.length === 0) {
    return <p class="empty-state">No blocks yet. Add one above to get started.</p>;
  }

  return (
    <BlockReorderContext.Provider value={{ pickedId, onPick: pickBlock }}>
      <div
        class={`block-list${picked ? " is-reordering" : ""}`}
        ref={listRef}
        inert={picked ? true : undefined}
      >
        {board.blocks.map((block, index) => {
          const isPicked = picked?.id === block.id;
          const props = {
            boardId: resolvedBoardId,
            first: index === 0,
            last: index === board.blocks.length - 1,
          };
          return (
            <div
              key={block.id}
              data-block-id={block.id}
              class={reorderItemClass(picked, index, block.id)}
              style={
                isPicked && picked
                  ? {
                      "--reorder-top": `${picked.top}px`,
                      "--reorder-left": `${picked.left}px`,
                      "--reorder-width": `${picked.width}px`,
                      "--reorder-height": `${picked.height}px`,
                      height: `${picked.placeholderHeight}px`,
                    }
                  : undefined
              }
            >
              {renderBlock(block, props)}
            </div>
          );
        })}
      </div>
      {picked && (
        <BlockReorderToolbar
          position={picked.targetIndex + 1}
          count={board.blocks.length}
          placing={placing}
          onMove={moveTarget}
          onPlace={() => void placePickedBlock()}
          onCancel={cancelReorder}
        />
      )}
    </BlockReorderContext.Provider>
  );
}
