import { h } from "preact";
import type { Draft } from "../islands/EventBlock";
import Input from "./ui/Input";

type EventTimeEditorProps = {
  draft: Draft;
  endTimeValid: boolean;
  onUpdate: (patch: Partial<Draft>) => void;
};

export default function EventTimeEditor({ draft, endTimeValid, onUpdate }: EventTimeEditorProps) {
  return (
    <section class="event-editor-section event-time-section" aria-label="Event time">
      <span class="field-label">Event time</span>
      <div class="event-time-row">
        <span class="event-time-row-label">Start</span>
        <Input
          type="date"
          class="event-line-input event-date-input"
          aria-label="Event start date"
          value={draft.date}
          onInput={(event) => onUpdate({ date: (event.target as HTMLInputElement).value })}
        />
        <Input
          type="time"
          class="event-line-input event-time-input"
          aria-label="Event start time"
          value={draft.time}
          onInput={(event) => onUpdate({ time: (event.target as HTMLInputElement).value })}
        />
      </div>
      <div class="event-time-row">
        <span class="event-time-row-label">End</span>
        <Input
          type="date"
          class="event-line-input event-date-input"
          aria-label="Event end date"
          aria-invalid={!endTimeValid}
          value={draft.endDate}
          onInput={(event) => onUpdate({ endDate: (event.target as HTMLInputElement).value })}
        />
        <Input
          type="time"
          class="event-line-input event-time-input"
          aria-label="Event end time"
          aria-invalid={!endTimeValid}
          value={draft.endTime}
          onInput={(event) => onUpdate({ endTime: (event.target as HTMLInputElement).value })}
        />
      </div>
      {!endTimeValid ? <p class="field-error">End must not be before the start.</p> : null}
    </section>
  );
}
