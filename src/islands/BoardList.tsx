import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import { deleteBoard, getBoards, setFavorite, sortBoards } from "../data/storage";
import type { Board } from "../data/models";

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

  useEffect(() => {
    getBoards().then((value) => setBoards(sortBoards(value)));
  }, [revision.value]);

  async function remove(id: string) {
    await deleteBoard(id);
    revision.value += 1;
  }

  async function toggleFavorite(board: Board) {
    await setFavorite(board.id, board.favorite !== true);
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
          <div class="board-card-actions">
            <button
              class={`icon-button star-button${board.favorite ? " is-favorite" : ""}`}
              aria-label={board.favorite ? "Unfavorite" : "Favorite"}
              aria-pressed={board.favorite === true}
              onClick={() => toggleFavorite(board)}
            >
              {board.favorite ? "★" : "☆"}
            </button>
            <button class="button button-danger" onClick={() => remove(board.id)}>
              Delete
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
