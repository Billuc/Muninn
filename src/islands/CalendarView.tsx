import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import type { Board, EventBlock as EventBlockData } from "../data/models";
import { getBoards } from "../data/storage";
import { expandEvent, type Occurrence } from "../data/recurrence";
import {
  dayKeyOf,
  dayStart,
  groupOccurrencesByDay,
  localDayKey,
  monthGrid,
  parseDayKey,
  shiftDayKey,
  shiftMonth,
  weekGrid,
} from "../data/calendar";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import CalendarEventDialog from "../components/CalendarEventDialog";

type ViewMode = "month" | "week";

type DialogState =
  | { mode: "create"; dayKey: string }
  | { mode: "edit"; boardId: string; block: EventBlockData }
  | null;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const LOOKBACK_MS = 31 * 86_400_000;

function formatMonthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(
    new Date(year, month - 1, 1),
  );
}

function formatWeekLabel(startKey: string, endKey: string): string {
  const start = parseDayKey(startKey);
  const end = parseDayKey(endKey);
  const formatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
  return `${formatter.format(new Date(start.year, start.month - 1, start.day))} – ${formatter.format(
    new Date(end.year, end.month - 1, end.day),
  )} ${end.year}`;
}

function formatTime(instant: string): string {
  return new Date(instant).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export default function CalendarView() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [view, setView] = useState<ViewMode>("month");
  const [anchor, setAnchor] = useState(() => localDayKey(new Date()));
  const [boardId, setBoardId] = useState("all");
  const [dialog, setDialog] = useState<DialogState>(null);
  const revision = sharedSignal("muninn:boardsRevision", 0);

  useEffect(() => {
    getBoards().then(setBoards);
  }, [revision.value]);

  const anchorParts = parseDayKey(anchor);
  const grid = view === "month" ? monthGrid(anchorParts.year, anchorParts.month) : weekGrid(anchor);
  const first = grid[0].key;
  const last = grid[grid.length - 1].key;
  const range = {
    start: dayStart(first) - LOOKBACK_MS,
    end: dayStart(shiftDayKey(last, 1)),
  };

  const occurrences: Occurrence[] = [];
  const boardTitles = new Map<string, string>();
  const eventBlocks = new Map<string, { boardId: string; block: EventBlockData }>();
  for (const board of boards) {
    if (boardId !== "all" && board.id !== boardId) continue;
    for (const block of board.blocks) {
      if (block.type !== "event") continue;
      eventBlocks.set(block.id, { boardId: board.id, block });
      for (const occurrence of expandEvent(block, range)) {
        occurrences.push(occurrence);
        boardTitles.set(occurrence.blockId, board.title);
      }
    }
  }
  const byDay = groupOccurrencesByDay(occurrences);
  const todayKey = localDayKey(new Date());
  const label =
    view === "month"
      ? formatMonthLabel(anchorParts.year, anchorParts.month)
      : formatWeekLabel(first, last);

  function move(delta: number) {
    if (view === "month") {
      const next = shiftMonth(anchorParts.year, anchorParts.month, delta);
      setAnchor(dayKeyOf(next.year, next.month, 1));
      return;
    }
    setAnchor(shiftDayKey(anchor, delta * 7));
  }

  function openCreate(dayKey: string) {
    setDialog({ mode: "create", dayKey });
  }

  function openEdit(blockId: string) {
    const entry = eventBlocks.get(blockId);
    if (!entry) return;
    setDialog({ mode: "edit", boardId: entry.boardId, block: entry.block });
  }

  return (
    <section class="calendar">
      <div class="row row-wrap calendar-toolbar">
        <IconButton label="Previous" size="sm" onClick={() => move(-1)}>
          ‹
        </IconButton>
        <h2 class="calendar-label">{label}</h2>
        <IconButton label="Next" size="sm" onClick={() => move(1)}>
          ›
        </IconButton>
        <Button variant="secondary" size="sm" onClick={() => setAnchor(localDayKey(new Date()))}>
          Today
        </Button>
        <select
          class="input"
          style={{ width: "auto" }}
          aria-label="View"
          value={view}
          onChange={(event) => setView((event.target as HTMLSelectElement).value as ViewMode)}
        >
          <option value="month">Month</option>
          <option value="week">Week</option>
        </select>
        <select
          class="input"
          style={{ width: "auto" }}
          aria-label="Board"
          value={boardId}
          onChange={(event) => setBoardId((event.target as HTMLSelectElement).value)}
        >
          <option value="all">All boards</option>
          {boards.map((board) => (
            <option key={board.id} value={board.id}>
              {board.title}
            </option>
          ))}
        </select>
      </div>

      <div
        class={view === "month" ? "calendar-grid calendar-month" : "calendar-grid calendar-week"}
      >
        {WEEKDAYS.map((weekday) => (
          <div class="calendar-weekday" key={weekday}>
            {weekday}
          </div>
        ))}
        {grid.map((day) => {
          const dayOccurrences = byDay.get(day.key) ?? [];
          const classes = ["calendar-day"];
          if (!day.inMonth) classes.push("is-outside");
          if (day.key === todayKey) classes.push("is-today");
          return (
            <div
              class={classes.join(" ")}
              key={day.key}
              onClick={(event) => {
                if (event.target === event.currentTarget) openCreate(day.key);
              }}
            >
              <span class="calendar-day-number">{day.dayOfMonth}</span>
              <ul class="calendar-events">
                {dayOccurrences.map(({ occurrence, continued, continues }) => (
                  <li
                    class={continued ? "calendar-event is-continued" : "calendar-event"}
                    key={`${occurrence.blockId}-${occurrence.start}-${day.key}`}
                  >
                    <button
                      type="button"
                      class="calendar-event-button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openEdit(occurrence.blockId);
                      }}
                    >
                      <span class="calendar-event-time">
                        {continued ? "…" : formatTime(occurrence.start)}
                      </span>
                      <span class="calendar-event-title">
                        {occurrence.title || "Untitled event"}
                      </span>
                      {continues ? <span class="calendar-event-more">→</span> : null}
                      {boardId === "all" ? (
                        <span class="calendar-event-board">
                          {boardTitles.get(occurrence.blockId)}
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <p class="calendar-hint">
        Click an empty day to create an event, or click an event to edit it.
      </p>

      {dialog ? (
        <CalendarEventDialog
          boards={boards}
          dayKey={dialog.mode === "create" ? dialog.dayKey : undefined}
          boardId={dialog.mode === "edit" ? dialog.boardId : undefined}
          block={dialog.mode === "edit" ? dialog.block : undefined}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </section>
  );
}
