import { h } from "preact";
import { useState } from "preact/hooks";
import { useUtilsContext } from "noxt/runtime";
import type { Board } from "../data/models";
import { boardDeletionMessage, getBoard } from "../data/storage";
import useBoardService from "./useBoardService";
import Button from "./ui/Button";
import IconButton from "./ui/IconButton";
import Icon from "./Icon";
import { showToast } from "./toast";
import TagEditor from "./TagEditor";

type BoardCardProps = {
  board: Board;
  onTagClick: (tag: string) => void;
};

export default function BoardCard({ board, onTagClick }: BoardCardProps) {
  const { page } = useUtilsContext();
  const service = useBoardService(board.id);
  const [editingTags, setEditingTags] = useState(false);

  /** Reads the board fresh so the delete confirm counts current media files. */
  async function freshBoard(): Promise<Board | undefined> {
    try {
      return await getBoard(board.id);
    } catch {
      showToast("Could not load board. Please try again.");
      return undefined;
    }
  }

  async function remove() {
    const fresh = await freshBoard();
    if (!fresh) return;
    if (!window.confirm(boardDeletionMessage(fresh))) return;
    await service.deleteBoard();
  }

  async function toggleFavorite() {
    await service.setFavorite(!board.favorite);
  }

  async function saveTags(tags: string[]) {
    await service.setTags(tags);
  }

  return (
    <article class="card board-card">
      <div class="board-card-main">
        <a href={page("/board", { id: board.id })} class="board-card-link">
          <h2 class="board-card-title">{board.title}</h2>
        </a>
        {board.tags.length > 0 ? (
          <div class="board-card-tags">
            {board.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                class="tag-chip"
                title={`Filter by ${tag}`}
                onClick={() => onTagClick(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        ) : null}
        {editingTags ? (
          <TagEditor tags={board.tags} onChange={saveTags} label={`Add a tag to ${board.title}`} />
        ) : null}
      </div>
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
        <IconButton
          label="Edit tags"
          title="Edit tags"
          size="sm"
          onClick={() => setEditingTags(!editingTags)}
          class={editingTags ? "is-active" : ""}
        >
          <Icon name="tag" />
        </IconButton>
        <Button variant="danger" size="sm" onClick={remove}>
          Delete
        </Button>
      </div>
    </article>
  );
}
