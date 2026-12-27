import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import { boardDeletionMessage, getBoards, sortBoards } from "../data/storage";
import { boardService } from "../services/boardService";
import type { Board } from "../data/models";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

  useEffect(() => {
    let active = true;
    getBoards()
      .then((value) => {
        if (!active) return;
        setBoards(sortBoards(value));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        showToast("Could not load boards. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [revision.value]);

  async function remove(board: Board) {
    if (!window.confirm(boardDeletionMessage(board))) return;
    await boardService.deleteBoard(board.id);
  }

  async function toggleFavorite(board: Board) {
    await boardService.setFavorite(board.id, !board.favorite);
  }

  if (loading) {
    return <SkeletonLoader count={3} variant="card" class="board-grid" label="Loading boards" />;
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
          </a>
          <div class="board-card-actions">
            <IconButton
              label={board.favorite ? "Unfavorite" : "Favorite"}
              active={board.favorite}
              size="sm"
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
