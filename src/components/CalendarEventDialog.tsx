import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Board, EventBlock as EventBlockData } from "../data/models";
import { createId } from "../data/storage";
import { boardService } from "../services/boardService";
import { expandEvent, isTimeZone, localTimeZone, zonedToInstant } from "../data/recurrence";
import { parseDayKey } from "../data/calendar";
import { blockOf, draftOf, type Draft } from "../islands/EventBlock";
import EventEditor from "./EventEditor";
import Button from "./ui/Button";
import Field from "./ui/Field";
import Input from "./ui/Input";

const PREVIEW_WINDOW_MS = 400 * 86_400_000;
const PREVIEW_LIMIT = 5;

type CalendarEventDialogProps = {
  boards: Board[];
  dayKey?: string;
  boardId?: string;
  block?: EventBlockData;
  onClose: () => void;
};

function newEventOnDay(dayKey: string): EventBlockData {
  const { year, month, day } = parseDayKey(dayKey);
  const timeZone = localTimeZone();
  const startsAt = zonedToInstant({ year, month, day, hour: 9, minute: 0, second: 0 }, timeZone);
  return {
    id: createId(),
    type: "event",
    title: "",
    startsAt: new Date(startsAt).toISOString(),
    timeZone,
    durationMinutes: 60,
    recurrence: null,
  };
}

type QuickAddFormProps = {
  boards: Board[];
  draft: Draft;
  targetBoardId: string;
  onBoardChange: (boardId: string) => void;
  onUpdate: (patch: Partial<Draft>) => void;
};

function QuickAddForm({
  boards,
  draft,
  targetBoardId,
  onBoardChange,
  onUpdate,
}: QuickAddFormProps) {
  return (
    <div class="calendar-quick-add">
      <Field label="Board">
        <select
          class="input"
          value={targetBoardId}
          onChange={(event) => onBoardChange((event.target as HTMLSelectElement).value)}
        >
          {boards.map((board) => (
            <option key={board.id} value={board.id}>
              {board.title}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Title">
        <Input
          value={draft.title}
          onInput={(event) => onUpdate({ title: (event.target as HTMLInputElement).value })}
        />
      </Field>
      <div class="row row-wrap">
        <Field label="Time">
          <Input
            type="time"
            value={draft.time}
            onInput={(event) => onUpdate({ time: (event.target as HTMLInputElement).value })}
          />
        </Field>
        <Field label="Duration (min)">
          <Input
            type="number"
            min="0"
            step="5"
            value={draft.durationMinutes}
            onInput={(event) =>
              onUpdate({ durationMinutes: (event.target as HTMLInputElement).value })
            }
          />
        </Field>
      </div>
    </div>
  );
}

export default function CalendarEventDialog({
  boards,
  dayKey,
  boardId,
  block,
  onClose,
}: CalendarEventDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isCreate = !block;
  const [targetBoardId, setTargetBoardId] = useState(boardId ?? boards[0]?.id ?? "");
  const [draft, setDraft] = useState<Draft>(() => draftOf(block ?? newEventOnDay(dayKey ?? "")));

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function update(patch: Partial<Draft>) {
    setDraft({ ...draft, ...patch });
  }

  async function save() {
    if (!isTimeZone(draft.timeZone)) return;
    if (isCreate) {
      const base = newEventOnDay(dayKey ?? "");
      const created = blockOf(draft, base);
      const updated = await boardService.addBlock(targetBoardId, created);
      if (updated) onClose();
      return;
    }
    if (!block || !boardId) return;
    const updated = await boardService.updateBlock(boardId, blockOf(draft, block));
    if (updated) onClose();
  }

  const timeZoneValid = isTimeZone(draft.timeZone);
  const preview = timeZoneValid && block ? blockOf(draft, block) : null;
  const upcoming =
    !preview || draft.frequency === "none"
      ? []
      : expandEvent(preview, { start: Date.now(), end: Date.now() + PREVIEW_WINDOW_MS }).slice(
          0,
          PREVIEW_LIMIT,
        );

  return (
    <dialog
      ref={dialogRef}
      class="calendar-event-dialog"
      aria-label={isCreate ? "Create event" : "Edit event"}
      onClose={onClose}
    >
      <h2 class="calendar-event-dialog-title">{isCreate ? "New event" : "Edit event"}</h2>
      {isCreate ? (
        <QuickAddForm
          boards={boards}
          draft={draft}
          targetBoardId={targetBoardId}
          onBoardChange={setTargetBoardId}
          onUpdate={update}
        />
      ) : (
        <EventEditor
          draft={draft}
          timeZoneValid={timeZoneValid}
          upcoming={upcoming}
          onUpdate={update}
        />
      )}
      <div class="row">
        <Button
          variant="primary"
          size="sm"
          disabled={!timeZoneValid || (isCreate && !targetBoardId)}
          onClick={save}
        >
          {isCreate ? "Create" : "Save"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => dialogRef.current?.close()}>
          Cancel
        </Button>
      </div>
    </dialog>
  );
}
