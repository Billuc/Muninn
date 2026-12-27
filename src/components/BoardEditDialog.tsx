import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import Button from "./ui/Button";
import Input from "./ui/Input";
import TagEditor from "./TagEditor";

type BoardEditDialogProps = {
  initialTitle: string;
  initialTags: string[];
  suggestions: string[];
  onSave: (title: string, tags: string[]) => void;
  onClose: () => void;
};

export default function BoardEditDialog({
  initialTitle,
  initialTags,
  suggestions,
  onSave,
  onClose,
}: BoardEditDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(initialTitle);
  const [tags, setTags] = useState(initialTags);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function submit(event: Event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSave(trimmed, tags);
  }

  return (
    <dialog ref={dialogRef} class="board-edit-dialog" aria-label="Edit board" onClose={onClose}>
      <form class="board-edit-form" onSubmit={submit}>
        <Input
          value={title}
          onInput={(event) => setTitle((event.target as HTMLInputElement).value)}
          aria-label="Board title"
        />
        <TagEditor tags={tags} suggestions={suggestions} onChange={setTags} label="Board tags" />
        <div class="board-edit-actions">
          <Button variant="primary" size="sm" type="submit">
            Save
          </Button>
          <Button
            variant="ghost"
            size="sm"
            type="button"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </Button>
        </div>
      </form>
    </dialog>
  );
}
