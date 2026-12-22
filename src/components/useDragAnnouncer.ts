import { useMemo, useState } from "preact/hooks";
import createDragAnnouncements from "./dragAnnouncements";
import type { DragAnnounce, DragItemNoun } from "./dragTypes";

export default function useDragAnnouncer(itemNoun: DragItemNoun) {
  const [announcement, setAnnouncement] = useState("");
  const announce = useMemo<DragAnnounce>(
    () => createDragAnnouncements(itemNoun, setAnnouncement),
    [itemNoun],
  );
  return { announcement, announce };
}
