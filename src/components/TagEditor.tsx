import { h } from "preact";
import { useId, useState } from "preact/hooks";
import { addTag, removeTag, suggestTags } from "../data/tags";
import Badge from "./ui/Badge";
import Icon from "./Icon";
import IconButton from "./ui/IconButton";
import Input from "./ui/Input";

type TagEditorProps = {
  tags: string[];
  suggestions: string[];
  onChange: (tags: string[]) => void;
  label?: string;
};

export default function TagEditor({
  tags,
  suggestions,
  onChange,
  label = "Add a tag",
}: TagEditorProps) {
  const [draft, setDraft] = useState("");
  const listId = useId();
  const matches = suggestTags(suggestions, draft, tags);

  function commit() {
    const next = addTag(tags, draft);
    if (next !== tags) onChange(next);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit();
    } else if (event.key === "Backspace" && !draft && tags.length > 0) {
      onChange(removeTag(tags, tags[tags.length - 1]));
    }
  }

  return (
    <div class="tag-editor">
      {tags.map((tag) => (
        // Keep focus in the input: blurring here would commit a pending draft
        // while the click below removes a tag, racing two whole-list saves.
        <span class="tag-editor-tag" key={tag} onMouseDown={(event) => event.preventDefault()}>
          <Badge>{tag}</Badge>
          <IconButton
            label={`Remove tag ${tag}`}
            size="sm"
            onClick={() => onChange(removeTag(tags, tag))}
          >
            <Icon name="x" />
          </IconButton>
        </span>
      ))}
      <Input
        value={draft}
        placeholder="Add tag…"
        ariaLabel={label}
        list={listId}
        class="tag-editor-input"
        onInput={(event) => setDraft((event.target as HTMLInputElement).value)}
        onKeyDown={onKeyDown}
        onBlur={commit}
      />
      <datalist id={listId}>
        {matches.map((tag) => (
          <option key={tag} value={tag} />
        ))}
      </datalist>
    </div>
  );
}
