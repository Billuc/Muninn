import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import { boardDeletionMessage, getBoards, sortBoards } from "../data/storage";
import { boardService } from "../services/boardService";
import type { Board } from "../data/models";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

  useEffect(() => {
    getBoards().then((value) => setBoards(sortBoards(value)));
  }, [revision.value]);

  async function remove(board: Board) {
    if (!window.confirm(boardDeletionMessage(board))) return;
    await boardService.deleteBoard(board.id);
  }

  async function toggleFavorite(board: Board) {
    await boardService.setFavorite(board.id, !board.favorite);
  }

  if (boards.length === 0) {
    return <p class="empty-state">No boards yet. Create one above to get started.</p>;
  }

  return (
    <div class="board-grid" style={{ marginTop: "var(--space-5)" }}>
      {boards.map((board) => (
        <article class="card board-card" key={board.id}>
          <a href={page("/board", { id: board.id })} class="board-card-link">
            <h2 class="board-card-title">{board.title}</h2>
            <span class="board-card-meta">
              {board.blocks.length} block{board.blocks.length === 1 ? "" : "s"}
            </span>
          </a>
          <div class="board-card-actions">
            <IconButton
              label={board.favorite ? "Unfavorite" : "Favorite"}
              active={board.favorite}
              onClick={() => toggleFavorite(board)}
              class="star-button"
            >
              <Icon name={board.favorite ? "star-filled" : "star"} />
            </IconButton>
            <Button variant="danger" size="sm" onClick={() => remove(board)}>
              Delete
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}
