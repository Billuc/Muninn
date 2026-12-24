import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import Button from "./ui/Button";
import Input from "./ui/Input";

type BoardRenameDialogProps = {
  initialTitle: string;
  onSave: (title: string) => void;
  onClose: () => void;
};

export default function BoardRenameDialog({
  initialTitle,
  onSave,
  onClose,
}: BoardRenameDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(initialTitle);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function submit(event: Event) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onSave(trimmed);
  }

  return (
    <dialog ref={dialogRef} class="board-rename-dialog" aria-label="Rename board" onClose={onClose}>
      <form class="board-rename-form" onSubmit={submit}>
        <Input
          value={title}
          onInput={(event) => setTitle((event.target as HTMLInputElement).value)}
          aria-label="Board title"
        />
        <div class="board-rename-actions">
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
