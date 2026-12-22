import { h } from "preact";
import type { Block } from "../data/models";
import { BLOCK_TYPE_LABELS, blockSummary } from "../data/blockPresentation";

type BlockCardContentProps = {
  block: Block;
};

export default function BlockCardContent({ block }: BlockCardContentProps) {
  return (
    <div class="block-reorder-card-text">
      <strong>{BLOCK_TYPE_LABELS[block.type]}</strong>
      <span>{blockSummary(block)}</span>
    </div>
  );
}
