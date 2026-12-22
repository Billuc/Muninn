import { h } from "preact";
import type { Block } from "../data/models";
import { BLOCK_TYPE_LABELS } from "../data/blockPresentation";
import type { DragHandleHandlers } from "./dragTypes";
import BlockCardContent from "./BlockCardContent";
import IconButton from "./ui/IconButton";

type BlockReorderCardProps = {
  block: Block;
  position: number;
  count: number;
  handleDisabled: boolean;
  dragging: boolean;
  dragHandlers: DragHandleHandlers;
};

export default function BlockReorderCard({
  block,
  position,
  count,
  handleDisabled,
  dragging,
  dragHandlers,
}: BlockReorderCardProps) {
  const label = BLOCK_TYPE_LABELS[block.type];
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
        grabbed={dragging}
        shortcuts="ArrowUp ArrowDown Home End"
        class="block-reorder-handle"
        onPointerDown={dragHandlers.onPointerDown}
        onPointerUp={dragHandlers.onPointerUp}
        onPointerCancel={dragHandlers.onPointerCancel}
        onKeyDown={dragHandlers.onKeyDown}
      >
        ⠿
      </IconButton>
      <BlockCardContent block={block} />
      <span class="block-reorder-position" aria-label={`Position ${position} of ${count}`}>
        {position}
      </span>
    </li>
  );
}
