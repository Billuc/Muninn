export function moveItemToIndex<T extends { id: string }>(
  items: T[],
  itemId: string,
  targetIndex: number,
): T[] {
  const currentIndex = items.findIndex((item) => item.id === itemId);
  if (
    currentIndex < 0 ||
    targetIndex < 0 ||
    targetIndex >= items.length ||
    currentIndex === targetIndex
  ) {
    return items;
  }
  const next = [...items];
  const [item] = next.splice(currentIndex, 1);
  next.splice(targetIndex, 0, item);
  return next;
}
