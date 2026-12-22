import { useEffect } from "preact/hooks";
import { updateDrag } from "./dragActions";
import { autoScrollDelta, pointerTarget } from "./dragShared";
import type { DragContext, DragItem, DragState } from "./dragTypes";

type UseDragAutoScrollProps<T extends DragItem> = {
  context: DragContext<T>;
  drag: DragState<T> | null;
};

export default function useDragAutoScroll<T extends DragItem>({
  context,
  drag,
}: UseDragAutoScrollProps<T>) {
  useEffect(() => {
    if (!drag?.active || drag.dropping) return;
    let frame = 0;
    const tick = () => {
      const current = context.dragRef.current;
      if (!current?.active || current.dropping) return;
      const list = context.scrollRoot === "list" ? context.listRef.current : null;
      const delta = autoScrollDelta(current.pointerY, list, context.scrollRoot);
      if (delta) {
        if (list) list.scrollTop += delta;
        else window.scrollBy(0, delta);
        const targetIndex = pointerTarget(context.listRef.current, current.id, current.pointerY);
        if (targetIndex !== undefined && targetIndex !== current.targetIndex) {
          updateDrag(context, { ...current, targetIndex });
          context.announce.position(targetIndex, context.itemsRef.current.length);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [context, drag?.active, drag?.dropping, context.scrollRoot]);
}
