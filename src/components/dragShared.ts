import { todoDropIndex } from "../data/todos";

export const DRAG_HANDLE_TITLE = "Drag to reorder. Keyboard: Arrow Up, Arrow Down, Home, End.";

export function pointerTarget(list: HTMLElement | null, id: string, pointerY: number) {
  if (!list) return undefined;
  const rects = Array.from(list.querySelectorAll<HTMLElement>("[data-drag-id]"))
    .filter((row) => row.dataset.dragId !== id)
    .map((row) => {
      const rect = row.getBoundingClientRect();
      return { top: rect.top, height: rect.height };
    });
  return todoDropIndex(rects, pointerY);
}

export function focusHandle(handle: HTMLButtonElement, list: HTMLElement | null, id: string) {
  requestAnimationFrame(() => {
    const current = handle.isConnected
      ? handle
      : Array.from(list?.querySelectorAll<HTMLElement>("[data-drag-id]") ?? [])
          .find((element) => element.dataset.dragId === id)
          ?.querySelector<HTMLButtonElement>("button");
    current?.focus({ preventScroll: true });
  });
}

export function keyboardTarget(key: string, originalIndex: number, count: number): number {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  const direction = key === "ArrowUp" ? -1 : 1;
  return Math.max(0, Math.min(count - 1, originalIndex + direction));
}

export function autoScrollDelta(
  pointerY: number,
  list: HTMLElement | null,
  scrollRoot: "window" | "list",
): number {
  const edge = 56;
  const bounds = scrollRoot === "list" ? list?.getBoundingClientRect() : undefined;
  const start = (bounds?.top ?? 0) + edge;
  const end = (bounds?.bottom ?? window.innerHeight) - edge;
  if (pointerY < start) return -Math.ceil((start - pointerY) / 4);
  if (pointerY > end) return Math.ceil((pointerY - end) / 4);
  return 0;
}
