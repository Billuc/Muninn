import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { NoteBlock as NoteBlockData } from "../data/models";
import { updateBlock } from "../data/storage";
import BlockActions from "./BlockActions";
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
  const revision = sharedSignal("muninn:boardRevision", 0);

  async function save() {
    await updateBlock(boardId, { ...block, text });
    revision.value += 1;
    setEditing(false);
  }

  return (
    <article class="card block-card">
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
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
