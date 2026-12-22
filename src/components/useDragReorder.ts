import { moveItemToIndex } from "../data/reorder";
import { finishPointer, moveByKeyboard, startDrag } from "./dragActions";
import type { DragHandleHandlers, DragItem, UseDragReorderOptions } from "./dragTypes";
import useDragAutoScroll from "./useDragAutoScroll";
import useDragContext from "./useDragContext";
import useDragEvents from "./useDragEvents";
import useDragLifecycle from "./useDragLifecycle";

export default function useDragReorder<T extends DragItem>(options: UseDragReorderOptions<T>) {
  const { context, drag, saving, announcement } = useDragContext(options);
  useDragEvents({ context, drag });
  useDragAutoScroll({ context, drag });
  useDragLifecycle(context);

  function setListRef(element: HTMLElement | null) {
    context.listRef.current = element;
  }

  function getHandleProps(id: string): DragHandleHandlers {
    return {
      onPointerDown: (event) => startDrag(context, event, id),
      onPointerUp: (event) => finishPointer(context, event, true),
      onPointerCancel: (event) => finishPointer(context, event, false),
      onKeyDown: (event) => void moveByKeyboard(context, event, id),
    };
  }

  const displayItems = drag?.active
    ? moveItemToIndex(drag.initialItems, drag.id, drag.targetIndex)
    : options.items;

  return { listRef: setListRef, drag, displayItems, saving, announcement, getHandleProps };
}

export type { DragHandleHandlers, DragItem, DragState } from "./dragTypes";
