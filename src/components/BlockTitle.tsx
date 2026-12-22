import { h } from "preact";
import { useState } from "preact/hooks";
import type { Block } from "../data/models";
import { blockTitle } from "../data/blockPresentation";
import useBoardService from "./useBoardService";
import Button from "./ui/Button";
import IconButton from "./ui/IconButton";
import Input from "./ui/Input";

type BlockTitleProps = {
  boardId: string;
  block: Block;
};

export default function BlockTitle({ boardId, block }: BlockTitleProps) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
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

  if (editing) {
    return (
      <div class="block-title-row">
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

  if (!currentTitle) {
    return (
      <div class="block-title-row">
        <Button variant="ghost" size="sm" onClick={startEditing}>
          Add title
        </Button>
      </div>
    );
  }

  return (
    <div class="block-title-row">
      <h3 class="block-title">{currentTitle}</h3>
      <IconButton label="Edit block title" size="sm" onClick={startEditing}>
        ✎
      </IconButton>
    </div>
  );
}
