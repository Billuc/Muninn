import { h } from "preact";
import type { Block } from "../data/models";
import { BLOCK_TYPE_LABELS, blockTitle } from "../data/blockPresentation";
import type { DragHandleHandlers } from "./dragTypes";
import { DRAG_HANDLE_TITLE } from "./dragShared";
import BlockCardContent from "./BlockCardContent";
import IconButton from "./ui/IconButton";
import Icon from "./Icon";

type BlockReorderCardProps = {
  block: Block;
  position: number;
  handleDisabled: boolean;
  dragging: boolean;
  dragHandlers: DragHandleHandlers;
};

export default function BlockReorderCard({
  block,
  position,
  handleDisabled,
  dragging,
  dragHandlers,
}: BlockReorderCardProps) {
  const label = blockTitle(block) || BLOCK_TYPE_LABELS[block.type];
  return (
    <li
      data-block-reorder-id={block.id}
      data-drag-id={block.id}
      class={`block-reorder-card${dragging ? " is-dragging" : ""}`}
    >
      <IconButton
        label={`Drag ${label} to reorder`}
        size="sm"
        disabled={handleDisabled}
        shortcuts="ArrowUp ArrowDown Home End"
        title={DRAG_HANDLE_TITLE}
        class="block-reorder-handle"
        onPointerDown={dragHandlers.onPointerDown}
        onPointerUp={dragHandlers.onPointerUp}
        onPointerCancel={dragHandlers.onPointerCancel}
        onKeyDown={dragHandlers.onKeyDown}
      >
        <Icon name="grip-vertical" />
      </IconButton>
      <BlockCardContent block={block} />
      <span class="block-reorder-position" aria-hidden="true">
        {position}
      </span>
    </li>
  );
}
