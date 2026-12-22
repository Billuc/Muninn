import type { TodoItem } from "./models";
import { moveItemToIndex } from "./reorder";

export function visibleTodos(items: TodoItem[], hideCompleted: boolean): TodoItem[] {
  return hideCompleted ? items.filter((item) => !item.completed) : items;
}

export function todoDropIndex(
  rects: readonly { top: number; height: number }[],
  pointerY: number,
): number {
  const index = rects.findIndex((rect) => pointerY < rect.top + rect.height / 2);
  return index < 0 ? rects.length : index;
}

export function reorderTodos(
  items: TodoItem[],
  hideCompleted: boolean,
  itemId: string,
  targetIndex: number,
): TodoItem[] {
  const shown = visibleTodos(items, hideCompleted);
  const reordered = moveItemToIndex(shown, itemId, targetIndex);
  if (reordered === shown) return items;
  let visibleIndex = 0;
  return items.map((item) => {
    if (hideCompleted && item.completed) return item;
    const next = reordered[visibleIndex];
    visibleIndex += 1;
    return next;
  });
}

export function completedCount(items: TodoItem[]): number {
  return items.filter((item) => item.completed).length;
}

export function withoutCompleted(items: TodoItem[]): TodoItem[] {
  return items.filter((item) => !item.completed);
}

export function todoEmptyText(items: TodoItem[], hideCompleted: boolean): string {
  if (items.length === 0) return "No to-do items yet.";
  if (hideCompleted) return "All items are checked and hidden.";
  return "No items to show.";
}
