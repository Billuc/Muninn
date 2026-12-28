import { h } from "preact";

type TagFilterBarProps = {
  tags: string[];
  active: string | null;
  onSelect: (tag: string | null) => void;
};

export default function TagFilterBar({ tags, active, onSelect }: TagFilterBarProps) {
  if (tags.length === 0) return null;

  return (
    <div class="tag-filter" role="group" aria-label="Filter boards by tag">
      <button
        type="button"
        class={`tag-chip${active === null ? " is-active" : ""}`}
        onClick={() => onSelect(null)}
      >
        All
      </button>
      {tags.map((tag) => {
        const isActive = active !== null && tag.toLowerCase() === active.toLowerCase();
        return (
          <button
            key={tag}
            type="button"
            class={`tag-chip${isActive ? " is-active" : ""}`}
            aria-pressed={isActive}
            onClick={() => onSelect(isActive ? null : tag)}
          >
            {tag}
          </button>
        );
      })}
    </div>
  );
}
