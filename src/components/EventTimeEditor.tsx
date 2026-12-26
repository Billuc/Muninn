import { h } from "preact";
import type { Draft } from "../islands/EventBlock";
import Input from "./ui/Input";

type EventTimeEditorProps = {
  draft: Draft;
  onUpdate: (patch: Partial<Draft>) => void;
};

export default function EventTimeEditor({ draft, onUpdate }: EventTimeEditorProps) {
  return (
    <section class="event-editor-section event-time-section" aria-label="Event time">
      <span class="field-label">Event time</span>
      <div class="event-time-row">
        <Input
          type="date"
          class="event-line-input event-date-input"
          aria-label="Event date"
          value={draft.date}
          onInput={(event) => onUpdate({ date: (event.target as HTMLInputElement).value })}
        />
        <Input
          type="time"
          class="event-line-input event-time-input"
          aria-label="Event time"
          value={draft.time}
          onInput={(event) => onUpdate({ time: (event.target as HTMLInputElement).value })}
        />
      </div>
      <div class="event-detail-row">
        <span class="event-detail-label">Duration</span>
        <div class="event-duration-control">
          <Input
            type="number"
            min="0"
            step="5"
            class="event-line-input event-duration-input"
            aria-label="Duration in minutes"
            value={draft.durationMinutes}
            onInput={(event) =>
              onUpdate({ durationMinutes: (event.target as HTMLInputElement).value })
            }
          />
          <span class="event-detail-unit">min</span>
        </div>
      </div>
    </section>
  );
}
