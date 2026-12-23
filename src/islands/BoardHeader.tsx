import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { getBoard } from "../data/storage";
import { renameRequest } from "../data/boardSignals";
import type { Board } from "../data/models";
import useBoardService from "../components/useBoardService";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Input from "../components/ui/Input";

export default function BoardHeader({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [board, setBoard] = useState<Board>();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const revision = sharedSignal("muninn:boardRevision", 0);
  const service = useBoardService(resolvedBoardId);

  useEffect(() => {
    if (!resolvedBoardId) return;
    let active = true;
    getBoard(resolvedBoardId).then((value) => {
      if (active) setBoard(value);
    });
    return () => {
      active = false;
    };
  }, [resolvedBoardId, revision.value]);

  useEffect(() => {
    if (renameRequest.value === 0 || !board) return;
    setTitle(board.title);
    setEditing(true);
  }, [renameRequest.value]);

  async function save() {
    if (!board || !title.trim()) return;
    const updated = await service.updateBoardMeta(title.trim());
    if (updated) setEditing(false);
  }

  async function toggleFavorite() {
    if (!board) return;
    await service.setFavorite(!board.favorite);
  }

  if (!resolvedBoardId) return <h1>Select a board</h1>;
  if (!board) return <h1>Board not found</h1>;

  return (
    <div class="row row-wrap" style={{ marginBottom: "var(--space-4)" }}>
      {editing ? (
        <Fragment>
          <Input
            value={title}
            onInput={(event) => setTitle((event.target as HTMLInputElement).value)}
          />
          <Button variant="primary" size="sm" onClick={save}>
            Save
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </Fragment>
      ) : (
        <Fragment>
          <h1 style={{ flex: 1, minWidth: 0 }}>{board.title}</h1>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setTitle(board?.title ?? "");
              setEditing(true);
            }}
          >
            Rename
          </Button>
          <IconButton
            label={board.favorite ? "Unfavorite" : "Favorite"}
            active={board.favorite}
            onClick={toggleFavorite}
            class="star-button"
          >
            {board.favorite ? "★" : "☆"}
          </IconButton>
        </Fragment>
      )}
    </div>
  );
}
