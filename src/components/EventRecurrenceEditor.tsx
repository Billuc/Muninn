import { h } from "preact";
import type { Draft } from "../islands/EventBlock";
import Field from "./ui/Field";
import Input from "./ui/Input";

type EventRecurrenceEditorProps = {
  draft: Draft;
  onUpdate: (patch: Partial<Draft>) => void;
};

const WEEKDAY_OPTIONS = [
  { iso: 1, label: "Mon" },
  { iso: 2, label: "Tue" },
  { iso: 3, label: "Wed" },
  { iso: 4, label: "Thu" },
  { iso: 5, label: "Fri" },
  { iso: 6, label: "Sat" },
  { iso: 7, label: "Sun" },
];

export default function EventRecurrenceEditor({ draft, onUpdate }: EventRecurrenceEditorProps) {
  const repeating = draft.frequency !== "none";
  const hasWeekdays = draft.frequency === "daily" || draft.frequency === "weekly";

  return (
    <section class="event-editor-section event-recurrence-section" aria-label="Repeat">
      <Field label="Repeat" class="event-line-field">
        <select
          class="input event-line-input"
          value={draft.frequency}
          onChange={(event) =>
            onUpdate({
              frequency: (event.target as HTMLSelectElement).value as Draft["frequency"],
            })
          }
        >
          <option value="none">Does not repeat</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </Field>
      {repeating ? (
        <div class="event-recurrence-details">
          <Field label="Every N" class="event-line-field">
            <Input
              type="number"
              min="1"
              class="event-line-input"
              value={draft.interval}
              onInput={(event) => onUpdate({ interval: (event.target as HTMLInputElement).value })}
            />
          </Field>
          <Field label="Ends" class="event-line-field">
            <select
              class="input event-line-input"
              value={draft.endKind}
              onChange={(event) =>
                onUpdate({ endKind: (event.target as HTMLSelectElement).value as Draft["endKind"] })
              }
            >
              <option value="never">Never</option>
              <option value="until">On a date</option>
              <option value="count">After N occurrences</option>
            </select>
          </Field>
          {draft.endKind === "until" ? (
            <Field label="Until" class="event-line-field">
              <Input
                type="date"
                class="event-line-input"
                value={draft.until}
                onInput={(event) => onUpdate({ until: (event.target as HTMLInputElement).value })}
              />
            </Field>
          ) : null}
          {draft.endKind === "count" ? (
            <Field label="Occurrences" class="event-line-field">
              <Input
                type="number"
                min="1"
                class="event-line-input"
                value={draft.count}
                onInput={(event) => onUpdate({ count: (event.target as HTMLInputElement).value })}
              />
            </Field>
          ) : null}
        </div>
      ) : null}
      {hasWeekdays ? (
        <div class="event-weekdays">
          <span class="field-label">Days</span>
          <div class="weekday-picker">
            {WEEKDAY_OPTIONS.map(({ iso, label }) => {
              const selected = draft.weekdays.includes(iso);
              return (
                <button
                  key={iso}
                  type="button"
                  class={selected ? "weekday-button is-selected" : "weekday-button"}
                  aria-pressed={selected}
                  onClick={() =>
                    onUpdate({
                      weekdays: selected
                        ? draft.weekdays.filter((day) => day !== iso)
                        : [...draft.weekdays, iso],
                    })
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p class="event-hint">
            {draft.frequency === "weekly"
              ? "Weekly series repeat on every selected day. Leave all days off to repeat on the weekday of the date above."
              : "Daily series only run on the selected days. Leave all days off to repeat every day."}
          </p>
        </div>
      ) : null}
    </section>
  );
}
