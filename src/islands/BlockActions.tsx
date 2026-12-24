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

export default function BlockActions({ boardId, blockId }: BlockActionsProps) {
  const activity = sharedSignal("muninn:reorderActivity", "");
  const reorderActive = activity.value !== "";
  const service = useBoardService(boardId);

  async function remove() {
    await service.deleteBlock(blockId);
  }

  return (
    <div class="block-actions">
      <IconButton label="Delete block" size="sm" danger disabled={reorderActive} onClick={remove}>
        ×
      </IconButton>
    </div>
  );
}
