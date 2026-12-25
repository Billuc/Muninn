import { h, Fragment } from "preact";
import type { TodoItem } from "../data/models";
import TodoItemRow from "./TodoItemRow";
import Icon from "./Icon";
import useDragReorder from "./useDragReorder";

type TodoDragListProps = {
  items: TodoItem[];
  scope: string;
  disabled: boolean;
  onDraggingChange: (dragging: boolean) => void;
  onReorder: (id: string, targetIndex: number) => Promise<void>;
  onChange: (item: TodoItem) => void;
  onTextChange: (item: TodoItem) => void;
  onFlush: () => void;
  onRemove: (id: string) => void;
};

export default function TodoDragList({
  items,
  scope,
  disabled,
  onDraggingChange,
  onReorder,
  onChange,
  onTextChange,
  onFlush,
  onRemove,
}: TodoDragListProps) {
  const { listRef, drag, displayItems, saving, announcement, getHandleProps } = useDragReorder({
    items,
    scope,
    itemNoun: "to-do",
    disabled,
    onDraggingChange,
    onReorder,
  });
  const controlsDisabled = disabled || saving || drag !== null;
  const draggedItem = drag?.active
    ? drag.initialItems.find((item) => item.id === drag.id)
    : undefined;

  return (
    <Fragment>
      <ul
        ref={listRef}
        class={`todo-list${drag?.active ? " is-dragging" : ""}`}
        aria-busy={drag?.active || undefined}
      >
        {displayItems.map((item) => {
          const dragging = Boolean(drag?.active && drag.id === item.id);
          return (
            <TodoItemRow
              key={item.id}
              item={item}
              disabled={controlsDisabled}
              handleDisabled={disabled || saving || (drag !== null && drag.id !== item.id)}
              dragging={dragging}
              dragHandlers={getHandleProps(item.id)}
              onChange={onChange}
              onTextChange={onTextChange}
              onFlush={onFlush}
              onRemove={onRemove}
            />
          );
        })}
      </ul>
      {drag && draggedItem && (
        <div
          class="todo-drag-preview"
          data-drag-preview={drag.id}
          aria-hidden="true"
          style={{
            left: `${drag.left}px`,
            top: `${drag.top}px`,
            width: `${drag.width}px`,
            height: `${drag.height}px`,
          }}
        >
          <span class="todo-drag-preview-handle">
            <Icon name="grip-vertical" />
          </span>
          <span class={`todo-drag-preview-text${draggedItem.completed ? " todo-item-done" : ""}`}>
            {draggedItem.text}
          </span>
        </div>
      )}
      <p class="sr-only" role="status" aria-atomic="true">
        {announcement}
      </p>
    </Fragment>
  );
}
