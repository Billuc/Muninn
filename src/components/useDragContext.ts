import { useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { DragContext, DragItem, DragState, UseDragReorderOptions } from "./dragTypes";
import useDragAnnouncer from "./useDragAnnouncer";

export default function useDragContext<T extends DragItem>({
  items,
  scope,
  itemNoun,
  disabled,
  keepActivity = false,
  scrollRoot = "window",
  onDraggingChange,
  onReorder,
}: UseDragReorderOptions<T>) {
  const [drag, setDrag] = useState<DragState<T> | null>(null);
  const [saving, setSaving] = useState(false);
  const dragRef = useRef<DragState<T> | null>(null);
  const listRef = useRef<HTMLElement>(null);
  const itemsRef = useRef(items);
  const savingRef = useRef(false);
  const onReorderRef = useRef(onReorder);
  const onDraggingChangeRef = useRef(onDraggingChange);
  const activity = sharedSignal("muninn:reorderActivity", "");
  const { announcement, announce } = useDragAnnouncer(itemNoun);
  itemsRef.current = items;
  onReorderRef.current = onReorder;
  onDraggingChangeRef.current = onDraggingChange;

  const contextRef = useRef<DragContext<T> | null>(null);
  if (!contextRef.current) {
    contextRef.current = {
      itemsRef,
      listRef,
      dragRef,
      savingRef,
      onReorderRef,
      onDraggingChangeRef,
      activity,
      scope,
      disabled,
      keepActivity,
      scrollRoot,
      announce,
      setDrag,
      setSaving,
    };
  }
  const context = contextRef.current;
  Object.assign(context, { activity, scope, disabled, keepActivity, scrollRoot, announce });
  return { context, drag, saving, announcement };
}
