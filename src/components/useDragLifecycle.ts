import { useEffect } from "preact/hooks";
import { finishDrag } from "./dragActions";
import type { DragContext, DragItem } from "./dragTypes";

export default function useDragLifecycle<T extends DragItem>(context: DragContext<T>) {
  useEffect(() => {
    if (context.disabled && context.dragRef.current) void finishDrag(context, false);
  }, [context, context.disabled]);

  useEffect(() => {
    const { activity, scope, keepActivity } = context;
    return () => {
      document.body.classList.remove("reorder-dragging");
      if (!keepActivity && activity.value === scope) activity.value = "";
    };
  }, [context, context.activity, context.scope, context.keepActivity]);
}
