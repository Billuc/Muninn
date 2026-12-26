import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import Button from "./ui/Button";
import Field from "./ui/Field";
import Input from "./ui/Input";

type CreateBoardDialogProps = {
  onCreate: (title: string) => Promise<boolean>;
  onClose: () => void;
};

export default function CreateBoardDialog({ onCreate, onClose }: CreateBoardDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function submit(event: Event) {
    event.preventDefault();
    const name = title.trim();
    if (!name) return;
    const created = await onCreate(name);
    if (created) dialogRef.current?.close();
  }

  return (
    <dialog ref={dialogRef} class="create-board-dialog" aria-label="Create board" onClose={onClose}>
      <form class="create-board-form" onSubmit={submit}>
        <h2 class="create-board-title">Create board</h2>
        <Field label="Board title">
          <Input
            aria-label="Board title"
            placeholder="New board name"
            value={title}
            onInput={(event) => setTitle((event.target as HTMLInputElement).value)}
          />
        </Field>
        <div class="create-board-actions">
          <Button variant="primary" size="sm" type="submit" disabled={!title.trim()}>
            Create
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
