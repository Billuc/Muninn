import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import { deleteBoard, getBoards } from "../data/storage";
import type { Board } from "../data/models";

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

  useEffect(() => {
    getBoards().then(setBoards);
  }, [revision.value]);

  async function remove(id: string) {
    await deleteBoard(id);
    revision.value += 1;
  }

  return (
    <div class="board-grid">
      {boards.length === 0 ? <p>No boards yet.</p> : null}
      {boards.map((board) => (
        <article class="card board-card" key={board.id}>
          <a href={page("/board", { id: board.id })}>
            <h2>{board.title}</h2>
            <small>{board.blocks.length} block(s)</small>
          </a>
          <button class="button button-danger" onClick={() => remove(board.id)}>
            Delete
          </button>
        </article>
      ))}
    </div>
  );
}
