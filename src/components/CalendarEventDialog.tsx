import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Board, EventBlock as EventBlockData } from "../data/models";
import { createId } from "../data/storage";
import { boardService } from "../services/boardService";
import { isTimeZone, localTimeZone } from "../data/recurrence";
import { localDayKey } from "../data/calendar";
import { blockOf, type Draft } from "../islands/EventBlock";
import Button from "./ui/Button";
import Field from "./ui/Field";
import Input from "./ui/Input";

type CalendarEventDialogProps = {
  boards: Board[];
  initialDayKey?: string;
  onClose: () => void;
};

function newDraft(dayKey: string): Draft {
  return {
    title: "",
    date: dayKey,
    time: "09:00",
    timeZone: localTimeZone(),
    durationMinutes: "60",
    frequency: "none",
    interval: "1",
    weekdays: [],
    endKind: "never",
    until: "",
    count: "10",
    exceptions: [],
  };
}

function emptyEventBlock(): EventBlockData {
  return {
    id: createId(),
    type: "event",
    title: "",
    startsAt: new Date().toISOString(),
    timeZone: localTimeZone(),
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
        <Field label="Date">
          <Input
            type="date"
            value={draft.date}
            onInput={(event) => onUpdate({ date: (event.target as HTMLInputElement).value })}
          />
        </Field>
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
  initialDayKey,
  onClose,
}: CalendarEventDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [targetBoardId, setTargetBoardId] = useState(boards[0]?.id ?? "");
  const [draft, setDraft] = useState<Draft>(() =>
    newDraft(initialDayKey ?? localDayKey(new Date())),
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function update(patch: Partial<Draft>) {
    setDraft({ ...draft, ...patch });
  }

  async function save() {
    if (!isTimeZone(draft.timeZone) || !targetBoardId || !draft.date || !draft.time) return;
    const updated = await boardService.addBlock(targetBoardId, blockOf(draft, emptyEventBlock()));
    if (updated) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      class="calendar-event-dialog"
      aria-label="Create event"
      onClose={onClose}
    >
      <h2 class="calendar-event-dialog-title">New event</h2>
      <QuickAddForm
        boards={boards}
        draft={draft}
        targetBoardId={targetBoardId}
        onBoardChange={setTargetBoardId}
        onUpdate={update}
      />
      <div class="row">
        <Button
          variant="primary"
          size="sm"
          disabled={!targetBoardId || !draft.date || !draft.time}
          onClick={save}
        >
          Create
        </Button>
        <Button variant="ghost" size="sm" onClick={() => dialogRef.current?.close()}>
          Cancel
        </Button>
      </div>
    </dialog>
  );
}
