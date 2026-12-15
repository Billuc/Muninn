import { h } from "preact";
import { sharedSignal } from "noxt/runtime";
import { deleteBlock, moveBlock } from "../data/storage";

type BlockActionsProps = {
  boardId: string;
  blockId: string;
  first: boolean;
  last: boolean;
};

export default function BlockActions({ boardId, blockId, first, last }: BlockActionsProps) {
  const revision = sharedSignal("muninn:boardRevision", 0);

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
      <button
        class="icon-button"
        disabled={first}
        aria-label="Move block up"
        onClick={() => move(-1)}
      >
        ↑
      </button>
      <button
        class="icon-button"
        disabled={last}
        aria-label="Move block down"
        onClick={() => move(1)}
      >
        ↓
      </button>
      <button class="icon-button icon-button-danger" aria-label="Delete block" onClick={remove}>
        ×
      </button>
    </div>
  );
}
