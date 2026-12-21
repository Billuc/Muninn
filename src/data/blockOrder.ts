export type BlockSlot = {
  id: string;
  top: number;
  bottom: number;
};

export function moveBlockToIndex<T extends { id: string }>(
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

export function blockTargetIndex(
  slots: BlockSlot[],
  pickedId: string,
  centerY: number,
  scrollY: number,
): number {
  let targetIndex = 0;
  for (const slot of slots) {
    if (slot.id === pickedId) continue;
    const midpoint = (slot.top + slot.bottom) / 2 - scrollY;
    if (midpoint >= centerY) break;
    targetIndex += 1;
  }
  return targetIndex;
}
