import type { TodoItem } from "./models";

export function visibleTodos(items: TodoItem[], hideCompleted: boolean): TodoItem[] {
  return hideCompleted ? items.filter((item) => !item.completed) : items;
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
