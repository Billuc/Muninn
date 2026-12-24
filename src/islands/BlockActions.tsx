import { h } from "preact";
import { sharedSignal } from "noxt/runtime";
import useBoardService from "../components/useBoardService";
import IconButton from "../components/ui/IconButton";

type BlockActionsProps = {
  boardId: string;
  blockId: string;
  first: boolean;
  last: boolean;
};

export default function BlockActions({ boardId, blockId, first, last }: BlockActionsProps) {
  const activity = sharedSignal("muninn:reorderActivity", "");
  const reorderActive = activity.value !== "";
  const service = useBoardService(boardId);

  async function move(direction: -1 | 1) {
    await service.moveBlock(blockId, direction);
  }

  async function remove() {
    await service.deleteBlock(blockId);
  }

  return (
    <div class="block-actions">
      <IconButton
        label="Move block up"
        size="sm"
        disabled={first || reorderActive}
        onClick={() => move(-1)}
      >
        ↑
      </IconButton>
      <IconButton
        label="Move block down"
        size="sm"
        disabled={last || reorderActive}
        onClick={() => move(1)}
      >
        ↓
      </IconButton>
      <IconButton label="Delete block" size="sm" danger disabled={reorderActive} onClick={remove}>
        ×
      </IconButton>
    </div>
  );
}
