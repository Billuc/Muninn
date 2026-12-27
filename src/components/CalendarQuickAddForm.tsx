import { h } from "preact";
import type { Board } from "../data/models";
import type { Draft } from "../islands/EventBlock";
import EventReminderField from "./EventReminderField";
import Field from "./ui/Field";
import Input from "./ui/Input";

type CalendarQuickAddFormProps = {
  boards: Board[];
  draft: Draft;
  targetBoardId: string;
  endTimeValid: boolean;
  onBoardChange: (boardId: string) => void;
  onUpdate: (patch: Partial<Draft>) => void;
};

export default function CalendarQuickAddForm({
  boards,
  draft,
  targetBoardId,
  endTimeValid,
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
        <Field label="From date">
          <Input
            type="date"
            value={draft.date}
            onInput={(event) => onUpdate({ date: (event.target as HTMLInputElement).value })}
          />
        </Field>
        <Field label="From time">
          <Input
            type="time"
            value={draft.time}
            onInput={(event) => onUpdate({ time: (event.target as HTMLInputElement).value })}
          />
        </Field>
      </div>
      <div class="row row-wrap">
        <Field label="To date">
          <Input
            type="date"
            invalid={!endTimeValid}
            value={draft.endDate}
            onInput={(event) => onUpdate({ endDate: (event.target as HTMLInputElement).value })}
          />
        </Field>
        <Field label="To time">
          <Input
            type="time"
            invalid={!endTimeValid}
            value={draft.endTime}
            onInput={(event) => onUpdate({ endTime: (event.target as HTMLInputElement).value })}
          />
        </Field>
      </div>
      {!endTimeValid ? <p class="field-error">To cannot be earlier than From.</p> : null}
      <EventReminderField
        value={draft.reminderMinutes}
        onChange={(reminderMinutes) => onUpdate({ reminderMinutes })}
      />
    </div>
  );
}
