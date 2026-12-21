export const REORDER_SCROLL_STEP = 64;
export const COMPACT_PREVIEW_HEIGHT = 96;

export type DropCardTarget = {
  top: number;
  bottom: number;
  targetIndex: number;
  originalIndex: number;
};

export function dropCardDocumentTop(target: DropCardTarget, scrollY: number): number {
  if (target.targetIndex === target.originalIndex) return target.top + scrollY;
  if (target.targetIndex < target.originalIndex) return target.top + scrollY;
  return target.bottom + scrollY - COMPACT_PREVIEW_HEIGHT;
}

export type ReorderScrollState = {
  targetIndex: number;
  remainder: number;
};

export function moveItemToIndex<T extends { id: string }>(
  items: T[],
  blockId: string,
  targetIndex: number,
): T[] {
  const currentIndex = items.findIndex((item) => item.id === blockId);
  if (
    currentIndex < 0 ||
    targetIndex < 0 ||
    targetIndex >= items.length ||
    currentIndex === targetIndex
  ) {
    return items;
  }
  const next = [...items];
  const [block] = next.splice(currentIndex, 1);
  next.splice(targetIndex, 0, block);
  return next;
}

export function moveReorderTarget(
  targetIndex: number,
  itemCount: number,
  direction: -1 | 1,
): number {
  return Math.max(0, Math.min(itemCount - 1, targetIndex + direction));
}

export function reorderScrollBoundary(
  scrollY: number,
  maxScrollY: number,
  delta: number,
): "start" | "end" | null {
  if (delta < 0 && scrollY <= 0) return "start";
  if (delta > 0 && scrollY >= maxScrollY - 1) return "end";
  return null;
}

export function advanceReorderTarget(
  state: ReorderScrollState,
  itemCount: number,
  delta: number,
  boundary: "start" | "end" | null = null,
  step = REORDER_SCROLL_STEP,
): ReorderScrollState {
  if (itemCount <= 0) return { targetIndex: 0, remainder: 0 };
  if (boundary) {
    return { targetIndex: boundary === "end" ? itemCount - 1 : 0, remainder: 0 };
  }
  const direction = Math.sign(delta);
  if (!direction) return state;
  let remainder = Math.sign(state.remainder) === direction ? state.remainder + delta : delta;
  let targetIndex = Math.max(0, Math.min(itemCount - 1, state.targetIndex));
  while (Math.abs(remainder) >= step) {
    const nextIndex = targetIndex + Math.sign(remainder);
    if (nextIndex < 0 || nextIndex >= itemCount) {
      remainder = 0;
      break;
    }
    targetIndex = nextIndex;
    remainder -= Math.sign(remainder) * step;
  }
  return { targetIndex, remainder };
}
