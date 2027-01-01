import { h } from "preact";
import type { Board } from "../data/models";
import type { AssistantAvailability } from "../services/assistantClient";
import Button from "./ui/Button";
import Field from "./ui/Field";

type AssistantPanelFormProps = {
  boards: Board[];
  selectedBoardId: string;
  status: AssistantAvailability;
  prompt: string;
  submitting: boolean;
  error: string;
  success: string;
  onBoardChange: (boardId: string) => void;
  onPromptChange: (prompt: string) => void;
  onSubmit: (event: Event) => void;
};

const STATUS_MESSAGES = {
  checking: "Checking assistant availability…",
  disabled: "Set your Mistral API key in Settings to enable the assistant.",
  unavailable:
    "The AI assistant requires the native app. api.mistral.ai sends no CORS headers and the API key cannot be stored in client-side JS.",
};

export default function AssistantPanelForm({
  boards,
  selectedBoardId,
  status,
  prompt,
  submitting,
  error,
  success,
  onBoardChange,
  onPromptChange,
  onSubmit,
}: AssistantPanelFormProps) {
  const disabled = status !== "ready" || submitting;

  return (
    <form class="assistant-form" onSubmit={onSubmit}>
      <Field label="Target board">
        <select
          class="input"
          aria-label="Target board"
          value={selectedBoardId}
          disabled={disabled}
          onChange={(event) => onBoardChange((event.target as HTMLSelectElement).value)}
        >
          <option value="">No board (board creation only)</option>
          {boards.map((board) => (
            <option key={board.id} value={board.id}>
              {board.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Request">
        <textarea
          class="input assistant-prompt"
          aria-label="Assistant request"
          placeholder="Create a board called Reading list"
          rows={4}
          value={prompt}
          disabled={disabled}
          onInput={(event) => onPromptChange((event.target as HTMLTextAreaElement).value)}
        />
      </Field>
      {status === "ready" ? (
        <p class="assistant-privacy">
          Only this request, the selected board’s ID/title, and time context are sent to Mistral.
          Validated actions run immediately.
        </p>
      ) : (
        <p class="assistant-status" role="status">
          {STATUS_MESSAGES[status]}
        </p>
      )}
      {error ? (
        <p class="assistant-message is-error" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p class="assistant-message is-success" role="status">
          {success}
        </p>
      ) : null}
      <div class="assistant-form-actions">
        <Button type="submit" size="sm" disabled={disabled || !prompt.trim()}>
          {submitting ? "Working…" : "Run request"}
        </Button>
      </div>
    </form>
  );
}
