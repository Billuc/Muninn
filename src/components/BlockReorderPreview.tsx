import { h } from "preact";
import type { Block } from "../data/models";
import type { DragState } from "./dragTypes";
import BlockCardContent from "./BlockCardContent";
import Icon from "./Icon";

type BlockReorderPreviewProps = {
  block: Block;
  drag: DragState<Block>;
};

export default function BlockReorderPreview({ block, drag }: BlockReorderPreviewProps) {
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
      <span class="block-reorder-preview-handle">
        <Icon name="grip-vertical" />
      </span>
      <BlockCardContent block={block} />
    </div>
  );
}
