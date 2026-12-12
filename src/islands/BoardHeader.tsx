import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { getBoard, saveBoard } from "../data/storage";
import type { Board } from "../data/models";

export default function BoardHeader({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : new URLSearchParams(window.location.search).get("id") ?? "");
  const [board, setBoard] = useState<Board>();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const revision = sharedSignal("muninn:boardRevision", 0);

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

  if (!resolvedBoardId) return <h1>Select a board</h1>;
  if (!board) return <h1>Board not found</h1>;

  return (
    <div class="row">
      {editing ? (
        <>
          <input
            class="input"
            value={title}
            onInput={(event) => setTitle((event.target as HTMLInputElement).value)}
          />
          <button class="button" onClick={save}>Save</button>
          <button class="button button-secondary" onClick={() => setEditing(false)}>Cancel</button>
        </>
      ) : (
        <>
          <h1>{board.title}</h1>
          <button
            class="button button-secondary"
            onClick={() => {
              setTitle(board?.title ?? "");
              setEditing(true);
            }}
          >
            Rename
          </button>
        </>
      )}
    </div>
  );
}
