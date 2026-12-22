import { h } from "preact";
import { useContext } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { deleteBlock, moveBlock } from "../data/storage";
import IconButton from "../components/ui/IconButton";
import { BlockReorderContext } from "../components/blockReorderContext";

type BlockActionsProps = {
  boardId: string;
  blockId: string;
  first: boolean;
  last: boolean;
};

export default function BlockActions({ boardId, blockId, first, last }: BlockActionsProps) {
  const revision = sharedSignal("muninn:boardRevision", 0);
  const reorder = useContext(BlockReorderContext);

  async function move(direction: -1 | 1) {
    await moveBlock(boardId, blockId, direction);
    revision.value += 1;
  }

  async function remove() {
    await deleteBlock(boardId, blockId);
    revision.value += 1;
  }

  return (
    <div class="block-actions">
      <IconButton
        label="Reorder blocks"
        size="sm"
        disabled={reorder.disabled}
        class="block-reorder-open"
        onClick={() => reorder.onOpenReorder(blockId)}
      >
        ↕
      </IconButton>
      <IconButton
        label="Move block up"
        size="sm"
        disabled={first || reorder.disabled}
        onClick={() => move(-1)}
      >
        ↑
      </IconButton>
      <IconButton
        label="Move block down"
        size="sm"
        disabled={last || reorder.disabled}
        onClick={() => move(1)}
      >
        ↓
      </IconButton>
      <IconButton
        label="Delete block"
        size="sm"
        danger
        disabled={reorder.disabled}
        onClick={remove}
      >
        ×
      </IconButton>
    </div>
  );
}
