import { h } from "preact";
import type { Board } from "../data/models";
import Button from "./ui/Button";
import Icon from "./Icon";
import IconButton from "./ui/IconButton";
import TagEditor from "./TagEditor";

type BoardCardProps = {
  board: Board;
  href: string;
  suggestions: string[];
  editingTags: boolean;
  onToggleFavorite: () => void;
  onDelete: () => void;
  onToggleEditTags: () => void;
  onTagsChange: (tags: string[]) => void;
  onTagClick: (tag: string) => void;
};

export default function BoardCard({
  board,
  href,
  suggestions,
  editingTags,
  onToggleFavorite,
  onDelete,
  onToggleEditTags,
  onTagsChange,
  onTagClick,
}: BoardCardProps) {
  return (
    <article class="card board-card">
      <div class="board-card-main">
        <a href={href} class="board-card-link">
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
          <TagEditor
            tags={board.tags}
            suggestions={suggestions}
            onChange={onTagsChange}
            label={`Add a tag to ${board.title}`}
          />
        ) : null}
      </div>
      <div class="board-card-actions">
        <IconButton
          label={board.favorite ? "Unfavorite" : "Favorite"}
          active={board.favorite}
          size="sm"
          onClick={onToggleFavorite}
          class="star-button"
        >
          <Icon name={board.favorite ? "star-filled" : "star"} />
        </IconButton>
        <IconButton
          label="Edit tags"
          title="Edit tags"
          size="sm"
          onClick={onToggleEditTags}
          class={editingTags ? "is-active" : ""}
        >
          <Icon name="tag" />
        </IconButton>
        <Button variant="danger" size="sm" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </article>
  );
}
