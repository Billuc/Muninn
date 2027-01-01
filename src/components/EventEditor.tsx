import { h } from "preact";
import type { Occurrence } from "../data/recurrence";
import { formatZoneDateTime, supportedTimeZones } from "../data/recurrence";
import type { Draft } from "../islands/EventBlock";
import EventRecurrenceEditor from "./EventRecurrenceEditor";
import EventReminderField from "./EventReminderField";
import EventTimeEditor from "./EventTimeEditor";
import Field from "./ui/Field";
import Input from "./ui/Input";

type EventEditorProps = {
  draft: Draft;
  timeZoneValid: boolean;
  endTimeValid: boolean;
  upcoming: Occurrence[];
  onUpdate: (patch: Partial<Draft>) => void;
};

export default function EventEditor({
  draft,
  timeZoneValid,
  endTimeValid,
  upcoming,
  onUpdate,
}: EventEditorProps) {
  return (
    <div class="event-editor">
      <Field label="Event title" class="event-title-field">
        <Input
          class="event-title-input"
          placeholder="Untitled event"
          value={draft.title}
          onInput={(event) => onUpdate({ title: (event.target as HTMLInputElement).value })}
        />
      </Field>
      <EventTimeEditor draft={draft} endTimeValid={endTimeValid} onUpdate={onUpdate} />
      <section class="event-editor-section" aria-label="Time zone">
        <Field
          label="Time zone"
          class="event-line-field"
          error={timeZoneValid ? undefined : "Unknown time zone. Pick one from the list."}
        >
          <Input
            list="muninn-time-zones"
            class="event-line-input"
            invalid={!timeZoneValid}
            value={draft.timeZone}
            onInput={(event) => onUpdate({ timeZone: (event.target as HTMLInputElement).value })}
          />
        </Field>
        <datalist id="muninn-time-zones">
          {supportedTimeZones().map((zone) => (
            <option key={zone} value={zone} />
          ))}
        </datalist>
      </section>
      <section class="event-editor-section" aria-label="Reminder">
        <EventReminderField
          value={draft.reminderMinutes}
          onChange={(reminderMinutes) => onUpdate({ reminderMinutes })}
        />
      </section>
      <EventRecurrenceEditor draft={draft} onUpdate={onUpdate} />
      {upcoming.length > 0 ? (
        <section class="event-editor-section event-occurrences" aria-label="Next occurrences">
          <span class="field-label">Next occurrences</span>
          <ul class="plain-list">
            {upcoming.map((occurrence) => (
              <li key={occurrence.start}>
                <span>{formatZoneDateTime(occurrence.start, draft.timeZone)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
