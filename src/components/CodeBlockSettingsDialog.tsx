import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { LANGUAGES } from "../data/highlight";
import Button from "./ui/Button";
import Field from "./ui/Field";

type CodeBlockSettingsDialogProps = {
  language: string;
  onSave: (language: string) => void;
  onClose: () => void;
};

export default function CodeBlockSettingsDialog({
  language,
  onSave,
  onClose,
}: CodeBlockSettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [value, setValue] = useState(language);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function submit(event: Event) {
    event.preventDefault();
    onSave(value);
  }

  return (
    <dialog
      ref={dialogRef}
      class="block-settings-dialog"
      aria-label="Code block settings"
      onClose={onClose}
    >
      <form class="block-settings-form" onSubmit={submit}>
        <Field label="Language">
          <select
            class="input"
            value={value}
            onChange={(event) => setValue((event.target as HTMLSelectElement).value)}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </Field>
        <div class="block-settings-actions">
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
