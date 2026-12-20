import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { getBoard, saveBoard, setFavorite } from "../data/storage";
import type { Board } from "../data/models";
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
  const boardsRevision = sharedSignal("muninn:boardsRevision", 0);

  useEffect(() => {
    getBoard(resolvedBoardId).then((value) => {
      setBoard(value);
    });
  }, [boardId, revision.value]);

  async function save() {
    if (!board || !title.trim()) return;
    await saveBoard({ ...board, title: title.trim() });
    revision.value += 1;
    setEditing(false);
  }

  async function toggleFavorite() {
    if (!board) return;
    await setFavorite(board.id, !board.favorite);
    revision.value += 1;
    boardsRevision.value += 1;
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
