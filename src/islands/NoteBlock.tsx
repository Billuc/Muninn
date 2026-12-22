import { h } from "preact";
import { useState } from "preact/hooks";
import type { NoteBlock as NoteBlockData } from "../data/models";
import useBoardService from "../components/useBoardService";
import BlockActions from "./BlockActions";
import BlockTitle from "../components/BlockTitle";
import Button from "../components/ui/Button";

type NoteBlockProps = {
  boardId: string;
  block: NoteBlockData;
  first: boolean;
  last: boolean;
};

export default function NoteBlock({ boardId, block, first, last }: NoteBlockProps) {
  const [text, setText] = useState(block.text);
  const [editing, setEditing] = useState(false);
  const service = useBoardService(boardId);

  async function save() {
    const updated = await service.updateBlock({ ...block, text });
    if (updated) setEditing(false);
  }

  return (
    <article class="card block-card">
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
      <BlockTitle boardId={boardId} block={block} />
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
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setText(block.text);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <p class="note-text">{block.text || "Empty note"}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setText(block.text);
              setEditing(true);
            }}
          >
            Edit
          </Button>
        </div>
      )}
    </article>
  );
}
