import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { NoteBlock as NoteBlockData, Board } from "../data/models";
import { getBoards } from "../data/storage";
import useBoardService from "../components/useBoardService";
import WikiLinkText from "../components/WikiLinkText";
import WikiLinkTextarea from "../components/WikiLinkTextarea";
import BlockHeader from "./BlockHeader";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";
import { showToast } from "../components/toast";

type NoteBlockProps = {
  boardId: string;
  block: NoteBlockData;
};

export default function NoteBlock({ boardId, block }: NoteBlockProps) {
  const [text, setText] = useState(block.text);
  const [editing, setEditing] = useState(false);
  const [boards, setBoards] = useState<Board[]>([]);
  const service = useBoardService(boardId);
  const revision = sharedSignal("muninn:boardsRevision", 0);

  useEffect(() => {
    let active = true;
    getBoards()
      .then((value) => {
        if (active) setBoards(value);
      })
      .catch(() => {
        if (active) showToast("Could not load boards. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [revision.value]);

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
          <WikiLinkTextarea
            value={text}
            boards={boards}
            ariaLabel="Note text"
            onInput={setText}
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
        <p class="note-text">
          {block.text ? <WikiLinkText text={block.text} boards={boards} /> : "Empty note"}
        </p>
      )}
    </article>
  );
}
