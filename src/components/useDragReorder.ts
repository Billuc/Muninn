import { useEffect, useRef, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { moveItemToIndex } from "../data/reorder";
import { todoDropIndex } from "../data/todos";

export type DragItem = { id: string };

export type DragState<T extends DragItem> = {
  id: string;
  pointerId: number;
  handle: HTMLButtonElement;
  initialItems: T[];
  originalIndex: number;
  targetIndex: number;
  startX: number;
  startY: number;
  pointerY: number;
  offsetX: number;
  offsetY: number;
  left: number;
  top: number;
  width: number;
  height: number;
  active: boolean;
  dropping: boolean;
};

export type DragHandleHandlers = {
  onPointerDown: (event: PointerEvent) => void;
  onPointerUp: (event: PointerEvent) => void;
  onPointerCancel: (event: PointerEvent) => void;
  onKeyDown: (event: KeyboardEvent) => void;
};

type UseDragReorderOptions<T extends DragItem> = {
  items: T[];
  scope: string;
  disabled: boolean;
  keepActivity?: boolean;
  scrollRoot?: "window" | "list";
  onDraggingChange?: (dragging: boolean) => void;
  onReorder: (id: string, targetIndex: number) => Promise<void>;
};

function pointerTarget(list: HTMLElement | null, id: string, pointerY: number) {
  if (!list) return undefined;
  const rects = Array.from(list.querySelectorAll<HTMLElement>("[data-drag-id]"))
    .filter((row) => row.dataset.dragId !== id)
    .map((row) => {
      const rect = row.getBoundingClientRect();
      return { top: rect.top, height: rect.height };
    });
  return todoDropIndex(rects, pointerY);
}

function focusHandle(handle: HTMLButtonElement, list: HTMLElement | null, id: string) {
  requestAnimationFrame(() => {
    const current = handle.isConnected
      ? handle
      : Array.from(list?.querySelectorAll<HTMLElement>("[data-drag-id]") ?? [])
          .find((element) => element.dataset.dragId === id)
          ?.querySelector<HTMLButtonElement>("button");
    current?.focus({ preventScroll: true });
  });
}

export default function useDragReorder<T extends DragItem>({
  items,
  scope,
  disabled,
  keepActivity = false,
  scrollRoot = "window",
  onDraggingChange,
  onReorder,
}: UseDragReorderOptions<T>) {
  const [drag, setDrag] = useState<DragState<T> | null>(null);
  const [saving, setSaving] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const dragRef = useRef<DragState<T> | null>(null);
  const listRef = useRef<HTMLElement>(null);
  const itemsRef = useRef(items);
  const savingRef = useRef(false);
  const onReorderRef = useRef(onReorder);
  const onDraggingChangeRef = useRef(onDraggingChange);
  const activity = sharedSignal("muninn:reorderActivity", "");
  itemsRef.current = items;
  onReorderRef.current = onReorder;
  onDraggingChangeRef.current = onDraggingChange;

  function updateDrag(next: DragState<T> | null) {
    dragRef.current = next;
    setDrag(next);
  }

  function setListRef(element: HTMLElement | null) {
    listRef.current = element;
  }

  function clearDrag(message = "") {
    const current = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!keepActivity && activity.value === scope) activity.value = "";
    if (current?.active) {
      onDraggingChangeRef.current?.(false);
      focusHandle(current.handle, listRef.current, current.id);
    }
    document.body.classList.remove("reorder-dragging");
    if (message) setAnnouncement(message);
  }

  function startDrag(event: PointerEvent, id: string) {
    if (
      disabled ||
      savingRef.current ||
      dragRef.current ||
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }
    const handle = event.currentTarget as HTMLButtonElement;
    const row = handle.closest<HTMLElement>("[data-drag-id]");
    const originalIndex = itemsRef.current.findIndex((item) => item.id === id);
    if (!row || originalIndex < 0) return;
    const rect = row.getBoundingClientRect();
    event.preventDefault();
    handle.focus({ preventScroll: true });
    updateDrag({
      id,
      pointerId: event.pointerId,
      handle,
      initialItems: itemsRef.current,
      originalIndex,
      targetIndex: originalIndex,
      startX: event.clientX,
      startY: event.clientY,
      pointerY: event.clientY,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      active: false,
      dropping: false,
    });
  }

  function moveDrag(event: PointerEvent) {
    const current = dragRef.current;
    if (!current || current.pointerId !== event.pointerId || current.dropping) return;
    event.preventDefault();
    const distance = Math.hypot(event.clientX - current.startX, event.clientY - current.startY);
    if (!current.active && distance < 4) return;
    const firstMove = !current.active;
    const targetIndex =
      pointerTarget(listRef.current, current.id, event.clientY) ?? current.targetIndex;
    if (firstMove) {
      activity.value = scope;
      onDraggingChangeRef.current?.(true);
      document.body.classList.add("reorder-dragging");
    }
    updateDrag({
      ...current,
      pointerY: event.clientY,
      left: event.clientX - current.offsetX,
      top: event.clientY - current.offsetY,
      targetIndex,
      active: true,
    });
    if (firstMove || targetIndex !== current.targetIndex) {
      setAnnouncement(`Position ${targetIndex + 1} of ${itemsRef.current.length}.`);
    }
  }

  async function finishDrag(commit: boolean) {
    const current = dragRef.current;
    if (!current || current.dropping) return;
    if (!current.active) {
      clearDrag();
      return;
    }
    updateDrag({ ...current, dropping: true });
    let message = "To-do reordering cancelled.";
    try {
      if (commit && current.targetIndex !== current.originalIndex) {
        await onReorderRef.current(current.id, current.targetIndex);
        message = `To-do moved to position ${current.targetIndex + 1} of ${itemsRef.current.length}.`;
      } else if (commit) {
        message = `To-do stayed at position ${current.originalIndex + 1}.`;
      }
    } catch {
      message = "The to-do order could not be saved.";
    } finally {
      clearDrag(message);
    }
  }

  function finishPointer(event: PointerEvent, commit: boolean) {
    if (dragRef.current?.pointerId === event.pointerId) void finishDrag(commit);
  }

  async function moveByKeyboard(event: KeyboardEvent, id: string) {
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    if (disabled || savingRef.current || dragRef.current) return;
    event.preventDefault();
    const currentItems = itemsRef.current;
    const originalIndex = currentItems.findIndex((item) => item.id === id);
    if (originalIndex < 0) return;
    const targetIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? currentItems.length - 1
          : Math.max(
              0,
              Math.min(currentItems.length - 1, originalIndex + (event.key === "ArrowUp" ? -1 : 1)),
            );
    if (targetIndex === originalIndex) return;
    const handle = event.currentTarget as HTMLButtonElement;
    savingRef.current = true;
    setSaving(true);
    try {
      await onReorderRef.current(id, targetIndex);
      setAnnouncement(`To-do moved to position ${targetIndex + 1} of ${currentItems.length}.`);
    } catch {
      setAnnouncement("The to-do order could not be saved.");
    } finally {
      savingRef.current = false;
      setSaving(false);
      focusHandle(handle, listRef.current, id);
    }
  }

  useEffect(() => {
    if (!drag) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && dragRef.current) {
        event.preventDefault();
        void finishDrag(false);
      }
    };
    const onPointerMove = (event: PointerEvent) => moveDrag(event);
    const onPointerUp = (event: PointerEvent) => finishPointer(event, true);
    const onPointerCancel = (event: PointerEvent) => finishPointer(event, false);
    const onBlur = () => {
      if (dragRef.current) void finishDrag(false);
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
  }, [drag?.pointerId]);

  useEffect(() => {
    if (!drag?.active || drag.dropping) return;
    let frame = 0;
    const tick = () => {
      const current = dragRef.current;
      if (!current?.active || current.dropping) return;
      const edge = 56;
      const list = scrollRoot === "list" ? listRef.current : null;
      const bounds = list?.getBoundingClientRect();
      const start = (bounds?.top ?? 0) + edge;
      const end = (bounds?.bottom ?? window.innerHeight) - edge;
      const delta =
        current.pointerY < start
          ? -Math.ceil((start - current.pointerY) / 4)
          : current.pointerY > end
            ? Math.ceil((current.pointerY - end) / 4)
            : 0;
      if (delta) {
        if (list) list.scrollTop += delta;
        else window.scrollBy(0, delta);
        const targetIndex = pointerTarget(listRef.current, current.id, current.pointerY);
        if (targetIndex !== undefined && targetIndex !== current.targetIndex) {
          updateDrag({ ...current, targetIndex });
          setAnnouncement(`Position ${targetIndex + 1} of ${itemsRef.current.length}.`);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [drag?.active, drag?.dropping, scrollRoot]);

  useEffect(() => {
    if (disabled && dragRef.current) void finishDrag(false);
  }, [disabled]);

  useEffect(() => {
    return () => {
      document.body.classList.remove("reorder-dragging");
      if (!keepActivity && activity.value === scope) activity.value = "";
    };
  }, [activity, scope]);

  function getHandleProps(id: string): DragHandleHandlers {
    return {
      onPointerDown: (event) => startDrag(event, id),
      onPointerUp: (event) => finishPointer(event, true),
      onPointerCancel: (event) => finishPointer(event, false),
      onKeyDown: (event) => void moveByKeyboard(event, id),
    };
  }

  const displayItems = drag?.active
    ? moveItemToIndex(drag.initialItems, drag.id, drag.targetIndex)
    : items;

  return { listRef: setListRef, drag, displayItems, saving, announcement, getHandleProps };
}
