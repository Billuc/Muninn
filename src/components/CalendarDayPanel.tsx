import { h } from "preact";
import { useUtilsContext } from "noxt/runtime";
import type { Occurrence } from "../data/recurrence";
import { parseDayKey } from "../data/calendar";
import Button from "./ui/Button";
import IconButton from "./ui/IconButton";
import Icon from "./Icon";

export interface DayEventEntry {
  occurrence: Occurrence;
  continued: boolean;
  continues: boolean;
  boardId: string;
  boardTitle: string;
}

type CalendarDayPanelProps = {
  dayKey: string;
  events: DayEventEntry[];
  onAddEvent: () => void;
  onClose: () => void;
};

function formatDayLabel(dayKey: string): string {
  const { year, month, day } = parseDayKey(dayKey);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function formatTime(instant: string): string {
  return new Date(instant).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function formatEntryTime(entry: DayEventEntry): string {
  if (entry.continued && entry.continues) return "All day";
  const start = entry.continued ? "…" : formatTime(entry.occurrence.start);
  const end = entry.continues ? "→" : formatTime(entry.occurrence.end);
  return `${start} – ${end}`;
}

export default function CalendarDayPanel({
  dayKey,
  events,
  onAddEvent,
  onClose,
}: CalendarDayPanelProps) {
  const { page } = useUtilsContext();

  return (
    <section class="calendar-day-panel" aria-label={`Events for ${formatDayLabel(dayKey)}`}>
      <div class="row row-wrap calendar-day-panel-header">
        <h3 class="calendar-day-panel-title">{formatDayLabel(dayKey)}</h3>
        <Button variant="primary" size="sm" onClick={onAddEvent}>
          Add event
        </Button>
        <IconButton label="Close day panel" size="sm" onClick={onClose}>
          <Icon name="x" />
        </IconButton>
      </div>
      {events.length === 0 ? (
        <p class="calendar-day-panel-empty">No events on this day.</p>
      ) : (
        <ul class="calendar-day-panel-events">
          {events.map((entry) => (
            <li key={`${entry.occurrence.blockId}-${entry.occurrence.start}`}>
              <a href={page("/board", { id: entry.boardId })} class="calendar-day-panel-event">
                <span class="calendar-event-time">{formatEntryTime(entry)}</span>
                <span class="calendar-event-title">
                  {entry.occurrence.title || "Untitled event"}
                </span>
                <span class="calendar-event-board">{entry.boardTitle}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
