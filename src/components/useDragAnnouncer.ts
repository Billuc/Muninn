import { useMemo, useState } from "preact/hooks";
import type { DragAnnounce } from "./dragTypes";

export default function useDragAnnouncer() {
  const [announcement, setAnnouncement] = useState("");
  const announce = useMemo<DragAnnounce>(
    () => ({
      position: (index, count) => setAnnouncement(`Position ${index + 1} of ${count}.`),
      moved: (index, count) => setAnnouncement(`To-do moved to position ${index + 1} of ${count}.`),
      stayed: (index) => setAnnouncement(`To-do stayed at position ${index + 1}.`),
      cancelled: () => setAnnouncement("To-do reordering cancelled."),
      saveError: () => setAnnouncement("The to-do order could not be saved."),
    }),
    [],
  );
  return { announcement, announce };
}
