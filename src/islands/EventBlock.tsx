import { h } from "preact";
import { useState } from "preact/hooks";
import type {
  EventBlock as EventBlockData,
  RecurrenceEnd,
  RecurrenceFrequency,
  RecurrenceRule,
} from "../data/models";
import useBoardService from "../components/useBoardService";
import {
  dateKeyOf,
  expandEvent,
  formatRecurrence,
  formatZoneDateTime,
  isTimeZone,
  localTimeZone,
  zonedParts,
  zonedToInstant,
} from "../data/recurrence";
import BlockHeader from "./BlockHeader";
import EventEditor from "../components/EventEditor";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";

type Frequency = "none" | RecurrenceFrequency;
type EndKind = RecurrenceEnd["kind"];

export interface Draft {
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
export function blockOf(draft: Draft, block: EventBlockData): EventBlockData {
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

type EventBlockProps = {
  boardId: string;
  block: EventBlockData;
};

export default function EventBlock({ boardId, block }: EventBlockProps) {
  const [draft, setDraft] = useState<Draft>(() => draftOf(block));
  const [editing, setEditing] = useState(false);
  const service = useBoardService(boardId);

  function update(patch: Partial<Draft>) {
    setDraft({ ...draft, ...patch });
  }

  async function save() {
    if (!isTimeZone(draft.timeZone)) return;
    const updated = await service.updateBlock(blockOf(draft, block));
    if (updated) setEditing(false);
  }

  function cancel() {
    setDraft(draftOf(block));
    setEditing(false);
  }

  function startEditing() {
    setDraft(draftOf(block));
    setEditing(true);
  }

  if (!editing) {
    return (
      <article class="card block-card">
        <BlockHeader
          boardId={boardId}
          block={block}
          actions={
            <IconButton
              label="Edit event"
              title="Edit event"
              size="sm"
              class="block-header-action"
              onClick={startEditing}
            >
              <Icon name="pencil" />
              <span class="block-header-action-label">Edit</span>
            </IconButton>
          }
        />
        <div class="event-summary">
          <p class="event-when">
            {formatZoneDateTime(block.startsAt, block.timeZone || localTimeZone())} ·{" "}
            {block.timeZone} · {block.durationMinutes} min
          </p>
          <p class="event-recurrence">{formatRecurrence(block.recurrence)}</p>
        </div>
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
    <article class="card block-card event-editing-card">
      <div class="event-edit-toolbar">
        <Button variant="ghost" size="sm" onClick={cancel}>
          Cancel
        </Button>
        <Button
          variant="ghost"
          size="sm"
          class="event-save-button"
          disabled={!timeZoneValid}
          onClick={save}
        >
          Save
        </Button>
      </div>
      <p class="event-hint">Editing applies to the whole series.</p>
      <EventEditor
        draft={draft}
        timeZoneValid={timeZoneValid}
        upcoming={upcoming}
        onUpdate={update}
      />
    </article>
  );
}
