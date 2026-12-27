import { h } from "preact";
import { useUtilsContext } from "noxt/runtime";
import type { Board } from "../data/models";
import { boardDeletionMessage } from "../data/storage";
import useBoardService from "./useBoardService";
import Button from "./ui/Button";
import IconButton from "./ui/IconButton";
import Icon from "./Icon";

type BoardCardProps = {
  board: Board;
};

export default function BoardCard({ board }: BoardCardProps) {
  const { page } = useUtilsContext();
  const service = useBoardService(board.id);

  async function remove() {
    if (!window.confirm(boardDeletionMessage(board))) return;
    await service.deleteBoard();
  }

  async function toggleFavorite() {
    await service.setFavorite(!board.favorite);
  }

  return (
    <article class="card board-card">
      <a href={page("/board", { id: board.id })} class="board-card-link">
        <h2 class="board-card-title">{board.title}</h2>
      </a>
      <div class="board-card-actions">
        <IconButton
          label={board.favorite ? "Unfavorite" : "Favorite"}
          active={board.favorite}
          size="sm"
          onClick={toggleFavorite}
          class="star-button"
        >
          <Icon name={board.favorite ? "star-filled" : "star"} />
        </IconButton>
        <Button variant="danger" size="sm" onClick={remove}>
          Delete
        </Button>
      </div>
    </article>
  );
}
