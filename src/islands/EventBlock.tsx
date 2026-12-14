import { h } from "preact";
import { useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type {
  EventBlock as EventBlockData,
  RecurrenceEnd,
  RecurrenceFrequency,
  RecurrenceRule,
} from "../data/models";
import { updateBlock } from "../data/storage";
import {
  dateKeyOf,
  expandEvent,
  formatRecurrence,
  formatZoneDateTime,
  isTimeZone,
  localTimeZone,
  supportedTimeZones,
  zonedParts,
  zonedToInstant,
} from "../data/recurrence";
import BlockActions from "./BlockActions";

type Frequency = "none" | RecurrenceFrequency;
type EndKind = RecurrenceEnd["kind"];

interface Draft {
  title: string;
  date: string;
  time: string;
  timeZone: string;
  durationMinutes: string;
  frequency: Frequency;
  interval: string;
  /** ISO weekdays, 1 is Monday. */
  weekdays: number[];
  endKind: EndKind;
  until: string;
  count: string;
  exceptions: string[];
}

const PREVIEW_WINDOW_MS = 400 * 86_400_000;
const PREVIEW_LIMIT = 5;
const WEEKDAY_OPTIONS = [
  { iso: 1, label: "Mon" },
  { iso: 2, label: "Tue" },
  { iso: 3, label: "Wed" },
  { iso: 4, label: "Thu" },
  { iso: 5, label: "Fri" },
  { iso: 6, label: "Sat" },
  { iso: 7, label: "Sun" },
];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function draftOf(block: EventBlockData): Draft {
  const timeZone = block.timeZone || localTimeZone();
  const startsAt = Date.parse(block.startsAt);
  const parts = zonedParts(Number.isNaN(startsAt) ? Date.now() : startsAt, timeZone);
  const rule = block.recurrence;
  return {
    title: block.title,
    date: dateKeyOf(parts),
    time: `${pad(parts.hour)}:${pad(parts.minute)}`,
    timeZone,
    durationMinutes: String(block.durationMinutes),
    frequency: rule?.frequency ?? "none",
    interval: String(rule?.interval ?? 1),
    weekdays: rule?.byWeekday ?? [],
    endKind: rule?.end.kind ?? "never",
    until: rule?.end.kind === "until" ? rule.end.date.slice(0, 10) : "",
    count: rule?.end.kind === "count" ? String(rule.end.count) : "10",
    exceptions: rule?.exceptions ?? [],
  };
}

/** The block a draft describes. The wall clock is kept, the zone may change. */
function blockOf(draft: Draft, block: EventBlockData): EventBlockData {
  const timeZone = draft.timeZone.trim() || localTimeZone();
  const [year, month, day] = draft.date.split("-").map(Number);
  const [hour, minute] = draft.time.split(":").map(Number);
  const startsAt = zonedToInstant(
    {
      year: year || 1970,
      month: month || 1,
      day: day || 1,
      hour: hour || 0,
      minute: minute || 0,
      second: 0,
    },
    timeZone,
  );

  let recurrence: RecurrenceRule | null = null;
  if (draft.frequency !== "none") {
    let end: RecurrenceEnd = { kind: "never" };
    if (draft.endKind === "until") end = { kind: "until", date: draft.until };
    else if (draft.endKind === "count") {
      end = { kind: "count", count: Math.max(1, Math.floor(Number(draft.count) || 1)) };
    }
    recurrence = {
      frequency: draft.frequency,
      interval: Math.max(1, Math.floor(Number(draft.interval) || 1)),
      byWeekday:
        draft.frequency === "daily" || draft.frequency === "weekly"
          ? [...new Set(draft.weekdays)].sort((left, right) => left - right)
          : [],
      end,
      exceptions: draft.exceptions,
    };
  }

  return {
    ...block,
    title: draft.title.trim(),
    startsAt: new Date(startsAt).toISOString(),
    timeZone,
    durationMinutes: Math.max(0, Math.floor(Number(draft.durationMinutes) || 0)),
    recurrence,
  };
}

export default function EventBlock({
  boardId,
  block,
  first,
  last,
}: {
  boardId: string;
  block: EventBlockData;
  first: boolean;
  last: boolean;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftOf(block));
  const [editing, setEditing] = useState(false);
  const revision = sharedSignal("muninn:boardRevision", 0);

  function update(patch: Partial<Draft>) {
    setDraft({ ...draft, ...patch });
  }

  async function save() {
    if (!isTimeZone(draft.timeZone)) return;
    await updateBlock(boardId, blockOf(draft, block));
    revision.value += 1;
    setEditing(false);
  }

  function cancel() {
    setDraft(draftOf(block));
    setEditing(false);
  }

  if (!editing) {
    return (
      <article class="card block-card">
        <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
        <div class="event-summary">
          <h3 class="event-title">{block.title || "Untitled event"}</h3>
          <p class="event-when">
            {formatZoneDateTime(block.startsAt, block.timeZone || localTimeZone())} ·{" "}
            {block.timeZone} · {block.durationMinutes} min
          </p>
          <p class="event-recurrence">{formatRecurrence(block.recurrence)}</p>
        </div>
        <button class="button button-secondary" onClick={() => setEditing(true)}>
          Edit
        </button>
      </article>
    );
  }

  // An unparsable zone would throw inside the zone conversion, so the preview
  // and the save button wait for a zone the runtime accepts.
  const timeZoneValid = isTimeZone(draft.timeZone);
  const preview = timeZoneValid ? blockOf(draft, block) : null;
  const upcoming =
    !preview || draft.frequency === "none"
      ? []
      : expandEvent(preview, { start: Date.now(), end: Date.now() + PREVIEW_WINDOW_MS }).slice(
          0,
          PREVIEW_LIMIT,
        );

  return (
    <article class="card block-card">
      <BlockActions boardId={boardId} blockId={block.id} first={first} last={last} />
      <p class="event-hint">
        Editing applies to the whole series.
      </p>
      <div class="event-editor">
        <label class="field">
          <span>Title</span>
          <input
            class="input"
            value={draft.title}
            onInput={(event) => update({ title: (event.target as HTMLInputElement).value })}
          />
        </label>
        <div class="row">
          <label class="field">
            <span>Date</span>
            <input
              class="input"
              type="date"
              value={draft.date}
              onInput={(event) => update({ date: (event.target as HTMLInputElement).value })}
            />
          </label>
          <label class="field">
            <span>Time</span>
            <input
              class="input"
              type="time"
              value={draft.time}
              onInput={(event) => update({ time: (event.target as HTMLInputElement).value })}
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
                update({ durationMinutes: (event.target as HTMLInputElement).value })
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
            onInput={(event) => update({ timeZone: (event.target as HTMLInputElement).value })}
          />
        </label>
        {timeZoneValid ? null : (
          <p class="field-error">Unknown time zone. Pick one from the list.</p>
        )}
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
                update({ frequency: (event.target as HTMLSelectElement).value as Frequency })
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
                onInput={(event) => update({ interval: (event.target as HTMLInputElement).value })}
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
                  update({ endKind: (event.target as HTMLSelectElement).value as EndKind })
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
                onInput={(event) => update({ until: (event.target as HTMLInputElement).value })}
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
                onInput={(event) => update({ count: (event.target as HTMLInputElement).value })}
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
                      update({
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
      <div class="row">
        <button class="button" disabled={!timeZoneValid} onClick={save}>
          Save
        </button>
        <button class="button button-secondary" onClick={cancel}>
          Cancel
        </button>
      </div>
    </article>
  );
}
