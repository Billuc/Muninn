import { h, Fragment } from "preact";
import type { TodoItem } from "../data/models";
import type { PickPlaceApi } from "./PickPlaceReorder";
import { pickPlaceItemClass, pickedReorderStyle } from "./PickPlaceReorder";
import IconButton from "./ui/IconButton";
import Input from "./ui/Input";

type TodoItemRowProps = {
  item: TodoItem;
  index: number;
  reorder: PickPlaceApi;
  onChange: (item: TodoItem) => void;
  onRemove: (id: string) => void;
};

export default function TodoItemRow({
  item,
  index,
  reorder,
  onChange,
  onRemove,
}: TodoItemRowProps) {
  const picked = reorder.picked;
  const isPicked = picked?.id === item.id;
  const pickDisabled =
    reorder.disabled || (reorder.pickedId !== null && reorder.pickedId !== item.id);
  const baseClass = `todo-reorder-item pick-place-item${item.completed ? " todo-item-done" : ""}`;

  function pick(event: MouseEvent) {
    const trigger = event.currentTarget as HTMLButtonElement;
    const list = trigger.closest("ul");
    if (list) reorder.pick(item.id, trigger, list, "To-do item");
  }

  return (
    <Fragment>
      {isPicked && picked && (
        <li
          data-reorder-placeholder={item.id}
          class="pick-place-placeholder todo-reorder-placeholder"
          style={{ height: `${picked.placeholderHeight}px` }}
          aria-hidden="true"
        />
      )}
      <li
        data-reorder-id={item.id}
        data-todo-id={item.id}
        class={pickPlaceItemClass(baseClass, picked, index, item.id)}
        style={isPicked && picked ? pickedReorderStyle(picked) : undefined}
      >
        <IconButton
          label={isPicked ? "To-do picked for reordering" : "Pick to-do to reorder"}
          size="sm"
          disabled={pickDisabled}
          class={isPicked ? "pick-place-active" : "todo-reorder-pick"}
          onClick={pick}
        >
          ↕
        </IconButton>
        <input
          type="checkbox"
          class="checkbox"
          checked={item.completed}
          disabled={reorder.disabled}
          onChange={() => onChange({ ...item, completed: !item.completed })}
        />
        <Input
          value={item.text}
          class="todo-text"
          disabled={reorder.disabled}
          onInput={(event) => onChange({ ...item, text: (event.target as HTMLInputElement).value })}
        />
        <IconButton
          label="Remove to-do"
          size="sm"
          danger
          disabled={reorder.disabled}
          onClick={() => onRemove(item.id)}
        >
          ×
        </IconButton>
      </li>
    </Fragment>
  );
}
