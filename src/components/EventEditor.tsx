import { h } from "preact";
import type { Occurrence } from "../data/recurrence";
import { formatZoneDateTime, supportedTimeZones } from "../data/recurrence";
import type { Draft } from "../islands/EventBlock";

type EventEditorProps = {
  draft: Draft;
  timeZoneValid: boolean;
  upcoming: Occurrence[];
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

export default function EventEditor({
  draft,
  timeZoneValid,
  upcoming,
  onUpdate,
}: EventEditorProps) {
  return (
    <div class="event-editor">
      <label class="field">
        <span>Title</span>
        <input
          class="input"
          value={draft.title}
          onInput={(event) => onUpdate({ title: (event.target as HTMLInputElement).value })}
        />
      </label>
      <div class="row">
        <label class="field">
          <span>Date</span>
          <input
            class="input"
            type="date"
            value={draft.date}
            onInput={(event) => onUpdate({ date: (event.target as HTMLInputElement).value })}
          />
        </label>
        <label class="field">
          <span>Time</span>
          <input
            class="input"
            type="time"
            value={draft.time}
            onInput={(event) => onUpdate({ time: (event.target as HTMLInputElement).value })}
          />
        </label>
        <label class="field">
          <span>Duration (minutes)</span>
          <input
            class="input"
            type="number"
            min="0"
            step="5"
            value={draft.durationMinutes}
            onInput={(event) =>
              onUpdate({ durationMinutes: (event.target as HTMLInputElement).value })
            }
          />
        </label>
      </div>
      <label class="field">
        <span>Time zone</span>
        <input
          class="input"
          list="muninn-time-zones"
          aria-invalid={!timeZoneValid}
          value={draft.timeZone}
          onInput={(event) => onUpdate({ timeZone: (event.target as HTMLInputElement).value })}
        />
      </label>
      {timeZoneValid ? null : <p class="field-error">Unknown time zone. Pick one from the list.</p>}
      <datalist id="muninn-time-zones">
        {supportedTimeZones().map((zone) => (
          <option key={zone} value={zone} />
        ))}
      </datalist>

      <div class="row">
        <label class="field">
          <span>Repeats</span>
          <select
            class="input"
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
        </label>
        {draft.frequency === "none" ? null : (
          <label class="field">
            <span>Every N</span>
            <input
              class="input"
              type="number"
              min="1"
              value={draft.interval}
              onInput={(event) => onUpdate({ interval: (event.target as HTMLInputElement).value })}
            />
          </label>
        )}
        {draft.frequency === "none" ? null : (
          <label class="field">
            <span>Ends</span>
            <select
              class="input"
              value={draft.endKind}
              onChange={(event) =>
                onUpdate({ endKind: (event.target as HTMLSelectElement).value as Draft["endKind"] })
              }
            >
              <option value="never">Never</option>
              <option value="until">On a date</option>
              <option value="count">After N occurrences</option>
            </select>
          </label>
        )}
        {draft.frequency !== "none" && draft.endKind === "until" ? (
          <label class="field">
            <span>Until</span>
            <input
              class="input"
              type="date"
              value={draft.until}
              onInput={(event) => onUpdate({ until: (event.target as HTMLInputElement).value })}
            />
          </label>
        ) : null}
        {draft.frequency !== "none" && draft.endKind === "count" ? (
          <label class="field">
            <span>Occurrences</span>
            <input
              class="input"
              type="number"
              min="1"
              value={draft.count}
              onInput={(event) => onUpdate({ count: (event.target as HTMLInputElement).value })}
            />
          </label>
        ) : null}
      </div>

      {draft.frequency === "daily" || draft.frequency === "weekly" ? (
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

      {upcoming.length > 0 ? (
        <div class="event-occurrences">
          <span class="field-label">Next occurrences</span>
          <ul class="plain-list">
            {upcoming.map((occurrence) => (
              <li key={occurrence.start}>
                <span>{formatZoneDateTime(occurrence.start, draft.timeZone)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
