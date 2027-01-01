import { Fragment, h } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { Board } from "../data/models";
import { getBoards } from "../data/storage";
import { localTimeZone } from "../data/recurrence";
import useBoardChanges from "../components/useBoardChanges";
import { executeAssistantActions } from "../services/assistantExecutor";
import { getAssistantStatus, requestAssistantActions } from "../services/assistantClient";
import type { AssistantAvailability, AssistantStatus } from "../services/assistantClient";
import type { AssistantBoard } from "../services/assistantActions";
import AssistantPanelForm from "../components/AssistantPanelForm";
import Icon from "../components/Icon";
import IconButton from "../components/ui/IconButton";

function currentBoardId(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("id") ?? "";
}

function byTitle(a: Board, b: Board): number {
  return a.title.localeCompare(b.title);
}

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : "The assistant request failed.";
}

async function runRequest(prompt: string, board: AssistantBoard | null): Promise<string> {
  const actions = await requestAssistantActions({
    prompt,
    board,
    now: new Date().toISOString(),
    timeZone: localTimeZone(),
  });
  const messages = await executeAssistantActions(actions);
  return messages.join(" ");
}

export default function AssistantPanel() {
  const [open, setOpen] = useState(false);
  const [boards, setBoards] = useState<Board[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState(currentBoardId);
  const [status, setStatus] = useState<AssistantAvailability>("checking");
  const [prompt, setPrompt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    getAssistantStatus().then((value: AssistantStatus) => {
      if (active) setStatus(value);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getBoards()
      .then((value) => {
        if (active) setBoards([...value].sort(byTitle));
      })
      .catch(() => {
        if (active) setError("Boards could not be loaded. Reload the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  useBoardChanges(() => {
    getBoards()
      .then((value) => setBoards([...value].sort(byTitle)))
      .catch(() => undefined);
  });

  async function submit(event: Event) {
    event.preventDefault();
    const value = prompt.trim();
    if (!value || submitting) return;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const board = boards.find((candidate) => candidate.id === selectedBoardId);
      const message = await runRequest(value, board ? { id: board.id, title: board.title } : null);
      setSuccess(message);
      setPrompt("");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Fragment>
      <button
        type="button"
        class="assistant-trigger"
        aria-label="Toggle AI assistant"
        aria-expanded={open}
        aria-controls="assistant-panel"
        onClick={() => setOpen(!open)}
      >
        <Icon name="sparkles" />
        <span>AI assistant</span>
      </button>
      {open ? (
        <section id="assistant-panel" class="assistant-panel" aria-labelledby="assistant-title">
          <header class="assistant-panel-header">
            <h2 id="assistant-title">AI assistant</h2>
            <IconButton label="Close AI assistant" size="sm" onClick={() => setOpen(false)}>
              <Icon name="x" />
            </IconButton>
          </header>
          <AssistantPanelForm
            boards={boards}
            selectedBoardId={selectedBoardId}
            status={status}
            prompt={prompt}
            submitting={submitting}
            error={error}
            success={success}
            onBoardChange={setSelectedBoardId}
            onPromptChange={setPrompt}
            onSubmit={submit}
          />
        </section>
      ) : null}
    </Fragment>
  );
}
