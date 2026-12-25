import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Block } from "../data/models";
import { blockTitle, patchBlockTitle } from "../data/blockPresentation";
import useBoardService from "../components/useBoardService";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";
import Input from "../components/ui/Input";

type BlockHeaderProps = {
  boardId: string;
  block: Block;
  hideTitle?: boolean;
};

export default function BlockHeader({ boardId, block, hideTitle = false }: BlockHeaderProps) {
  const [title, setTitle] = useState(() => blockTitle(block));
  const activity = sharedSignal("muninn:reorderActivity", "");
  const reorderActive = activity.value !== "";
  const service = useBoardService(boardId);

  function changeTitle(value: string) {
    setTitle(value);
    service.schedule(`block-title:${block.id}`, (board) => patchBlockTitle(board, block.id, value));
  }

  function flushTitle() {
    void service.flush();
  }

  async function remove() {
    await service.deleteBlock(block.id);
  }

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
        <IconButton label="Delete block" size="sm" danger disabled={reorderActive} onClick={remove}>
          <span class="block-delete-glyph">
            <Icon name="trash" />
          </span>
        </IconButton>
      </div>
    </div>
  );
}
