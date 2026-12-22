import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Board, EventBlock as EventBlockData } from "../data/models";
import { createId } from "../data/storage";
import { boardService } from "../services/boardService";
import { isTimeZone, localTimeZone } from "../data/recurrence";
import { localDayKey } from "../data/calendar";
import { blockOf, type Draft } from "../islands/EventBlock";
import Button from "./ui/Button";
import CalendarQuickAddForm from "./CalendarQuickAddForm";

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
      <CalendarQuickAddForm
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
