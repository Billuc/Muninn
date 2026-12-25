import { h } from "preact";
import type { Block } from "../data/models";
import { BLOCK_TYPE_ICONS, BLOCK_TYPE_LABELS, blockTitle } from "../data/blockPresentation";
import Icon from "./Icon";

type BlockCardContentProps = {
  block: Block;
};

export default function BlockCardContent({ block }: BlockCardContentProps) {
  const title = blockTitle(block);
  return (
    <div class="block-reorder-card-text">
      <strong>
        <span class="block-type-icon" aria-hidden="true">
          <Icon name={BLOCK_TYPE_ICONS[block.type]} />
        </span>
        {title || BLOCK_TYPE_LABELS[block.type]}
      </strong>
    </div>
  );
}
