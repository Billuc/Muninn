import { h } from "preact";
import type { Block } from "../data/models";
import { BLOCK_TYPE_LABELS, blockSummary } from "../data/blockPresentation";
import type { DragHandleHandlers, DragState } from "./useDragReorder";
import IconButton from "./ui/IconButton";

type BlockReorderCardProps = {
  block: Block;
  position: number;
  count: number;
  handleDisabled: boolean;
  dragging: boolean;
  dragHandlers: DragHandleHandlers;
};

type BlockCardContentProps = {
  block: Block;
};

export function BlockCardContent({ block }: BlockCardContentProps) {
  return (
    <div class="block-reorder-card-text">
      <strong>{BLOCK_TYPE_LABELS[block.type]}</strong>
      <span>{blockSummary(block)}</span>
    </div>
  );
}

type BlockReorderPreviewProps = {
  block: Block;
  drag: DragState<Block>;
};

export function BlockReorderPreview({ block, drag }: BlockReorderPreviewProps) {
  return (
    <div
      class="block-reorder-preview"
      data-drag-preview={drag.id}
      aria-hidden="true"
      style={{
        left: `${drag.left}px`,
        top: `${drag.top}px`,
        width: `${drag.width}px`,
        height: `${drag.height}px`,
      }}
    >
      <span class="block-reorder-preview-handle">↕</span>
      <BlockCardContent block={block} />
    </div>
  );
}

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
        ↕
      </IconButton>
      <BlockCardContent block={block} />
      <span class="block-reorder-position" aria-label={`Position ${position} of ${count}`}>
        {position}
      </span>
    </li>
  );
}
