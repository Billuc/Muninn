import { h } from "preact";
import type { ComponentChildren } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Block } from "../data/models";
import { blockTitle, patchBlockTitle } from "../data/blockPresentation";
import useBoardService from "../components/useBoardService";
import BlockActionsMenu from "../components/BlockActionsMenu";
import type { BlockMenuEntry, BlockMenuItem } from "../components/BlockActionsMenu";
import Input from "../components/ui/Input";

type BlockHeaderProps = {
  boardId: string;
  block: Block;
  hideTitle?: boolean;
  actions?: ComponentChildren;
  menuItems?: BlockMenuItem[];
};

export default function BlockHeader({
  boardId,
  block,
  hideTitle = false,
  actions,
  menuItems,
}: BlockHeaderProps) {
  const [title, setTitle] = useState(() => blockTitle(block));
  const activity = sharedSignal("muninn:reorderActivity", "");
  const reorderActive = activity.value !== "";
  const service = useBoardService(boardId);

  function changeTitle(value: string) {
    setTitle(value);
    service.schedule(
      `block-title:${block.id}`,
      (board) => patchBlockTitle(board, block.id, value),
      { blockId: block.id, blockType: block.type },
    );
  }

  function flushTitle() {
    void service.flush();
  }

  async function remove() {
    await service.deleteBlock(block.id);
  }

  const deleteItem: BlockMenuItem = {
    label: "Delete block",
    icon: "trash",
    danger: true,
    onSelect: remove,
  };
  const entries: BlockMenuEntry[] = menuItems?.length
    ? [...menuItems, "separator", deleteItem]
    : [deleteItem];

  return (
    <div class="block-header">
      {!hideTitle && (
        <Input
          ariaLabel="Block title"
          placeholder="Add title"
          class="block-title-input"
          value={title}
          disabled={reorderActive}
          onInput={(event) => changeTitle((event.target as HTMLInputElement).value)}
          onBlur={flushTitle}
        />
      )}
      <div class="block-header-actions">
        {actions}
        <BlockActionsMenu label="Block actions" entries={entries} disabled={reorderActive} />
      </div>
    </div>
  );
}
