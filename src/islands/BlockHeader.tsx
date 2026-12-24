import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Block } from "../data/models";
import { blockTitle } from "../data/blockPresentation";
import useBoardService from "../components/useBoardService";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Input from "../components/ui/Input";

type BlockHeaderProps = {
  boardId: string;
  block: Block;
  hideTitle?: boolean;
};

export default function BlockHeader({ boardId, block, hideTitle = false }: BlockHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const activity = sharedSignal("muninn:reorderActivity", "");
  const reorderActive = activity.value !== "";
  const service = useBoardService(boardId);
  const currentTitle = blockTitle(block);

  function startEditing() {
    setTitle(currentTitle);
    setEditing(true);
  }

  async function save() {
    const next = title.trim();
    if (next === currentTitle) {
      setEditing(false);
      return;
    }
    const updated = await service.patchBlock(block.id, (existing) => ({
      ...existing,
      title: next,
    }));
    if (updated) setEditing(false);
  }

  async function remove() {
    await service.deleteBlock(block.id);
  }

  if (editing && !hideTitle) {
    return (
      <div class="block-header">
        <Input
          ariaLabel="Block title"
          placeholder="Block title"
          value={title}
          onInput={(event) => setTitle((event.target as HTMLInputElement).value)}
        />
        <Button variant="primary" size="sm" onClick={save}>
          Save
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <div class="block-header">
      {!hideTitle &&
        (currentTitle ? (
          <h3 class="block-title">{currentTitle}</h3>
        ) : (
          <Button variant="ghost" size="sm" onClick={startEditing}>
            Add title
          </Button>
        ))}
      <div class="block-header-actions">
        {!hideTitle && currentTitle && (
          <IconButton label="Edit block title" size="sm" onClick={startEditing}>
            ✎
          </IconButton>
        )}
        <IconButton label="Delete block" size="sm" danger disabled={reorderActive} onClick={remove}>
          ×
        </IconButton>
      </div>
    </div>
  );
}
