import { useEffect } from "preact/hooks";
import { finishDrag } from "./dragActions";
import type { DragContext, DragItem } from "./dragTypes";

export default function useDragLifecycle<T extends DragItem>(context: DragContext<T>) {
  useEffect(() => {
    if (context.disabled && context.dragRef.current) void finishDrag(context, false);
  }, [context.disabled]);

  useEffect(() => {
    return () => {
      document.body.classList.remove("reorder-dragging");
      if (!context.keepActivity && context.activity.value === context.scope) {
        context.activity.value = "";
      }
    };
  }, [context.activity, context.scope, context.keepActivity]);
}
