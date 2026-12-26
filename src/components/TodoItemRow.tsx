import { h } from "preact";
import type { TodoItem } from "../data/models";
import type { DragHandleHandlers } from "./dragTypes";
import { DRAG_HANDLE_TITLE } from "./dragShared";
import IconButton from "./ui/IconButton";
import Icon from "./Icon";
import Input from "./ui/Input";

type TodoItemRowProps = {
  item: TodoItem;
  disabled: boolean;
  handleDisabled: boolean;
  dragging: boolean;
  dragHandlers: DragHandleHandlers;
  onChange: (item: TodoItem) => void;
  onTextChange: (item: TodoItem) => void;
  onFlush: () => void;
  onRemove: (id: string) => void;
};

export default function TodoItemRow({
  item,
  disabled,
  handleDisabled,
  dragging,
  dragHandlers,
  onChange,
  onTextChange,
  onFlush,
  onRemove,
}: TodoItemRowProps) {
  const classes = ["todo-drag-item"];
  if (item.completed) classes.push("todo-item-done");
  if (dragging) classes.push("is-dragging");

  function flushOnEnter(event: KeyboardEvent) {
    if (event.key === "Enter") onFlush();
  }

  return (
    <li data-todo-id={item.id} data-drag-id={item.id} class={classes.join(" ")}>
      <IconButton
        label="Drag to-do to reorder"
        size="sm"
        disabled={handleDisabled}
        shortcuts="ArrowUp ArrowDown Home End"
        title={DRAG_HANDLE_TITLE}
        class="todo-drag-handle"
        onPointerDown={dragHandlers.onPointerDown}
        onPointerUp={dragHandlers.onPointerUp}
        onPointerCancel={dragHandlers.onPointerCancel}
        onKeyDown={dragHandlers.onKeyDown}
      >
        <Icon name="grip-vertical" />
      </IconButton>
      <input
        type="checkbox"
        class="checkbox"
        checked={item.completed}
        disabled={disabled}
        onChange={() => onChange({ ...item, completed: !item.completed })}
      />
      <Input
        value={item.text}
        class="todo-text"
        disabled={disabled}
        onInput={(event) =>
          onTextChange({ ...item, text: (event.target as HTMLInputElement).value })
        }
        onBlur={onFlush}
        onKeyDown={flushOnEnter}
      />
      <IconButton
        label="Remove to-do"
        size="sm"
        danger
        class="todo-remove-button"
        disabled={disabled}
        onClick={() => onRemove(item.id)}
      >
        <Icon name="trash" />
      </IconButton>
    </li>
  );
}
