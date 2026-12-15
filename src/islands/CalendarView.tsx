import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import type { Board } from "../data/models";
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

type ViewMode = "month" | "week";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** How far before the grid an occurrence may start and still reach into it. */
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
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

  useEffect(() => {
    getBoards().then(setBoards);
  }, [revision.value]);

  const anchorParts = parseDayKey(anchor);
  const grid = view === "month" ? monthGrid(anchorParts.year, anchorParts.month) : weekGrid(anchor);
  const first = grid[0].key;
  const last = grid[grid.length - 1].key;
  // Multi-day events that started before the grid still reach into it.
  const range = {
    start: dayStart(first) - LOOKBACK_MS,
    end: dayStart(shiftDayKey(last, 1)),
  };

  const occurrences: Occurrence[] = [];
  const boardTitles = new Map<string, string>();
  for (const board of boards) {
    if (boardId !== "all" && board.id !== boardId) continue;
    for (const block of board.blocks) {
      if (block.type !== "event") continue;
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

  return (
    <section class="calendar">
      <div class="row calendar-toolbar">
        <button class="icon-button" aria-label="Previous" onClick={() => move(-1)}>
          ‹
        </button>
        <h2 class="calendar-label">{label}</h2>
        <button class="icon-button" aria-label="Next" onClick={() => move(1)}>
          ›
        </button>
        <button class="button button-secondary" onClick={() => setAnchor(localDayKey(new Date()))}>
          Today
        </button>
        <select
          class="input"
          aria-label="View"
          value={view}
          onChange={(event) => setView((event.target as HTMLSelectElement).value as ViewMode)}
        >
          <option value="month">Month</option>
          <option value="week">Week</option>
        </select>
        <select
          class="input"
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

      <div class={view === "month" ? "calendar-grid calendar-month" : "calendar-grid calendar-week"}>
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
            <div class={classes.join(" ")} key={day.key}>
              <span class="calendar-day-number">{day.dayOfMonth}</span>
              <ul class="calendar-events">
                {dayOccurrences.map(({ occurrence, continued, continues }) => (
                  <li
                    class={
                      continued
                        ? "calendar-event is-continued"
                        : "calendar-event"
                    }
                    key={`${occurrence.blockId}-${occurrence.start}-${day.key}`}
                  >
                    <span class="calendar-event-time">
                      {continued ? "…" : formatTime(occurrence.start)}
                    </span>
                    <span class="calendar-event-title">
                      {occurrence.title || "Untitled event"}
                    </span>
                    {continues ? <span class="calendar-event-more">→</span> : null}
                    {boardId === "all" ? (
                      <span class="calendar-event-board">{boardTitles.get(occurrence.blockId)}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <p class="calendar-hint">
        Events from every board are shown, each labelled with its board; use the board picker to
        narrow the view. Add and edit events as blocks on a board.
      </p>
      <p>
        <a href={page("/")}>All boards</a>
      </p>
    </section>
  );
}
