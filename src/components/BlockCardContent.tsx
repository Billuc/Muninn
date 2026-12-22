import { h } from "preact";
import type { Block } from "../data/models";
import {
  BLOCK_TYPE_ICONS,
  BLOCK_TYPE_LABELS,
  blockSummary,
  blockTitle,
} from "../data/blockPresentation";

type BlockCardContentProps = {
  block: Block;
};

export default function BlockCardContent({ block }: BlockCardContentProps) {
  const title = blockTitle(block);
  const summary = blockSummary(block);
  return (
    <div class="block-reorder-card-text">
      <strong>
        <span class="block-type-icon" aria-hidden="true">
          {BLOCK_TYPE_ICONS[block.type]}
        </span>
        {title || BLOCK_TYPE_LABELS[block.type]}
      </strong>
      {summary !== title && <span>{summary}</span>}
    </div>
  );
}
