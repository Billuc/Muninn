import type { DragContext, DragItem, DragState } from "./dragTypes";
import { focusHandle, keyboardTarget, pointerTarget } from "./dragShared";

export function updateDrag<T extends DragItem>(
  context: DragContext<T>,
  next: DragState<T> | null,
): void {
  context.dragRef.current = next;
  context.setDrag(next);
}

export function clearDrag<T extends DragItem>(
  context: DragContext<T>,
  announcement?: () => void,
): void {
  const current = context.dragRef.current;
  context.dragRef.current = null;
  context.setDrag(null);
  if (!context.keepActivity && context.activity.value === context.scope) {
    context.activity.value = "";
  }
  if (current?.active) {
    context.onDraggingChangeRef.current?.(false);
    focusHandle(current.handle, context.listRef.current, current.id);
  }
  document.body.classList.remove("reorder-dragging");
  announcement?.();
}

export function startDrag<T extends DragItem>(
  context: DragContext<T>,
  event: PointerEvent,
  id: string,
): void {
  if (
    context.disabled ||
    context.savingRef.current ||
    context.dragRef.current ||
    !event.isPrimary ||
    event.button !== 0
  ) {
    return;
  }
  const row = (event.currentTarget as HTMLElement).closest<HTMLElement>("[data-drag-id]");
  const handle = row?.querySelector<HTMLButtonElement>("button");
  const originalIndex = context.itemsRef.current.findIndex((item) => item.id === id);
  if (!row || !handle || originalIndex < 0) return;
  const rect = row.getBoundingClientRect();
  event.preventDefault();
  handle.focus({ preventScroll: true });
  updateDrag(context, {
    id,
    pointerId: event.pointerId,
    handle,
    initialItems: context.itemsRef.current,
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

export function moveDrag<T extends DragItem>(context: DragContext<T>, event: PointerEvent): void {
  const current = context.dragRef.current;
  if (!current || current.pointerId !== event.pointerId || current.dropping) return;
  event.preventDefault();
  const distance = Math.hypot(event.clientX - current.startX, event.clientY - current.startY);
  if (!current.active && distance < 4) return;
  const firstMove = !current.active;
  const targetIndex =
    pointerTarget(context.listRef.current, current.id, event.clientY) ?? current.targetIndex;
  if (firstMove) {
    context.activity.value = context.scope;
    context.onDraggingChangeRef.current?.(true);
    document.body.classList.add("reorder-dragging");
  }
  updateDrag(context, {
    ...current,
    pointerY: event.clientY,
    left: event.clientX - current.offsetX,
    top: event.clientY - current.offsetY,
    targetIndex,
    active: true,
  });
  if (firstMove || targetIndex !== current.targetIndex) {
    context.announce.position(targetIndex, context.itemsRef.current.length);
  }
}

export async function finishDrag<T extends DragItem>(
  context: DragContext<T>,
  commit: boolean,
): Promise<void> {
  const current = context.dragRef.current;
  if (!current || current.dropping) return;
  if (!current.active) {
    clearDrag(context);
    return;
  }
  updateDrag(context, { ...current, dropping: true });
  let announcement = context.announce.cancelled;
  try {
    if (commit && current.targetIndex !== current.originalIndex) {
      await context.onReorderRef.current(current.id, current.targetIndex);
      announcement = () =>
        context.announce.moved(current.targetIndex, context.itemsRef.current.length);
    } else if (commit) {
      announcement = () => context.announce.stayed(current.originalIndex);
    }
  } catch {
    announcement = context.announce.saveError;
  } finally {
    clearDrag(context, announcement);
  }
}

export function finishPointer<T extends DragItem>(
  context: DragContext<T>,
  event: PointerEvent,
  commit: boolean,
): void {
  if (context.dragRef.current?.pointerId === event.pointerId) void finishDrag(context, commit);
}

export async function moveByKeyboard<T extends DragItem>(
  context: DragContext<T>,
  event: KeyboardEvent,
  id: string,
): Promise<void> {
  if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
  if (context.disabled || context.savingRef.current || context.dragRef.current) return;
  event.preventDefault();
  const currentItems = context.itemsRef.current;
  const originalIndex = currentItems.findIndex((item) => item.id === id);
  if (originalIndex < 0) return;
  const targetIndex = keyboardTarget(event.key, originalIndex, currentItems.length);
  if (targetIndex === originalIndex) return;
  const handle = event.currentTarget as HTMLButtonElement;
  context.savingRef.current = true;
  context.setSaving(true);
  try {
    await context.onReorderRef.current(id, targetIndex);
    context.announce.moved(targetIndex, currentItems.length);
  } catch {
    context.announce.saveError();
  } finally {
    context.savingRef.current = false;
    context.setSaving(false);
    focusHandle(handle, context.listRef.current, id);
  }
}
