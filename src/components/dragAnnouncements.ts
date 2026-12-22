import type { DragAnnounce, DragItemNoun } from "./dragTypes";

export default function createDragAnnouncements(
  itemNoun: DragItemNoun,
  setAnnouncement: (message: string) => void,
): DragAnnounce {
  const label = itemNoun === "block" ? "Block" : "To-do";
  return {
    position: (index, count) => setAnnouncement(`Position ${index + 1} of ${count}.`),
    moved: (index, count) =>
      setAnnouncement(`${label} moved to position ${index + 1} of ${count}.`),
    stayed: (index) => setAnnouncement(`${label} stayed at position ${index + 1}.`),
    cancelled: () => setAnnouncement(`${label} reordering cancelled.`),
    saveError: () => setAnnouncement(`The ${itemNoun} order could not be saved.`),
  };
}
