import { h } from "preact";
import { useState } from "preact/hooks";
import type { NoteBlock as NoteBlockData } from "../data/models";
import useBoardService from "../components/useBoardService";
import BlockHeader from "./BlockHeader";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";

type NoteBlockProps = {
  boardId: string;
  block: NoteBlockData;
};

export default function NoteBlock({ boardId, block }: NoteBlockProps) {
  const [text, setText] = useState(block.text);
  const [editing, setEditing] = useState(false);
  const service = useBoardService(boardId);

  async function save() {
    const updated = await service.updateBlock({ ...block, text });
    if (updated) setEditing(false);
  }

  function cancel() {
    setText(block.text);
    setEditing(false);
  }

  function startEditing() {
    setText(block.text);
    setEditing(true);
  }

  return (
    <article class="card block-card">
      <BlockHeader
        boardId={boardId}
        block={block}
        actions={
          !editing ? (
            <IconButton
              label="Edit note"
              title="Edit note"
              size="sm"
              class="block-header-action"
              onClick={startEditing}
            >
              <Icon name="pencil" />
              <span class="block-header-action-label">Edit</span>
            </IconButton>
          ) : undefined
        }
      />
      {editing ? (
        <div>
          <textarea
            class="input"
            aria-label="Note text"
            value={text}
            onInput={(event) => setText((event.target as HTMLTextAreaElement).value)}
          />
          <div class="row" style={{ marginTop: "var(--space-3)" }}>
            <Button variant="primary" size="sm" onClick={save}>
              Save
            </Button>
            <Button variant="ghost" size="sm" onClick={cancel}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <p class="note-text">{block.text || "Empty note"}</p>
      )}
    </article>
  );
}
