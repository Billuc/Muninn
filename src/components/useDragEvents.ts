import { useEffect } from "preact/hooks";
import { finishDrag, finishPointer, moveDrag } from "./dragActions";
import type { DragContext, DragItem, DragState } from "./dragTypes";

type UseDragEventsProps<T extends DragItem> = {
  context: DragContext<T>;
  drag: DragState<T> | null;
};

export default function useDragEvents<T extends DragItem>({
  context,
  drag,
}: UseDragEventsProps<T>) {
  useEffect(() => {
    if (!drag) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && context.dragRef.current) {
        event.preventDefault();
        void finishDrag(context, false);
      }
    };
    const onPointerMove = (event: PointerEvent) => moveDrag(context, event);
    const onPointerUp = (event: PointerEvent) => finishPointer(context, event, true);
    const onPointerCancel = (event: PointerEvent) => finishPointer(context, event, false);
    const onBlur = () => {
      if (context.dragRef.current) void finishDrag(context, false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("blur", onBlur);
    };
  }, [context, drag?.pointerId]);
}
