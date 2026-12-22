import { h } from "preact";
import type { Board } from "../data/models";
import type { Draft } from "../islands/EventBlock";
import Field from "./ui/Field";
import Input from "./ui/Input";

type CalendarQuickAddFormProps = {
  boards: Board[];
  draft: Draft;
  targetBoardId: string;
  onBoardChange: (boardId: string) => void;
  onUpdate: (patch: Partial<Draft>) => void;
};

export default function CalendarQuickAddForm({
  boards,
  draft,
  targetBoardId,
  onBoardChange,
  onUpdate,
}: CalendarQuickAddFormProps) {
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
