import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import useBoardChanges from "../components/useBoardChanges";
import type { Board } from "../data/models";
import { getBoards } from "../data/storage";
import { expandEvent, type Occurrence } from "../data/recurrence";
import {
  dayKeyOf,
  dayStart,
  groupOccurrencesByDay,
  localDayKey,
  monthDelta,
  monthGrid,
  parseDayKey,
  shiftDayKey,
  shiftMonth,
  weekGrid,
} from "../data/calendar";
import Button from "../components/ui/Button";
import IconButton from "../components/ui/IconButton";
import Icon from "../components/Icon";
import CalendarEventDialog from "../components/CalendarEventDialog";
import CalendarDayPanel, { type DayEventEntry } from "../components/CalendarDayPanel";
import CalendarMonthPicker from "../components/CalendarMonthPicker";
import CalendarViewToggle, { type CalendarViewMode } from "../components/CalendarViewToggle";
import useCalendarSwipe from "../components/useCalendarSwipe";
import useCalendarGridAnimation from "../components/useCalendarGridAnimation";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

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
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<CalendarViewMode>("month");
  const [anchor, setAnchor] = useState(() => localDayKey(new Date()));
  const [boardId, setBoardId] = useState("all");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [creating, setCreating] = useState<{ dayKey?: string } | null>(null);
  // Unfiltered: reads every board for the event view and the board picker.
  const revision = useBoardChanges();
  const { gridRef, animate: animateGrid } = useCalendarGridAnimation(anchor, view);

  useEffect(() => {
    let active = true;
    getBoards()
      .then((value) => {
        if (!active) return;
        setBoards(value);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        showToast("Could not load calendar. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [revision]);

  const anchorParts = parseDayKey(anchor);
  const grid = view === "month" ? monthGrid(anchorParts.year, anchorParts.month) : weekGrid(anchor);
  const first = grid[0].key;
  const last = grid[grid.length - 1].key;
  const range = {
    start: dayStart(first) - LOOKBACK_MS,
    end: dayStart(shiftDayKey(last, 1)),
  };

  const occurrences: Occurrence[] = [];
  const eventBoards = new Map<string, { boardId: string; boardTitle: string }>();
  for (const board of boards) {
    if (boardId !== "all" && board.id !== boardId) continue;
    for (const block of board.blocks) {
      if (block.type !== "event") continue;
      eventBoards.set(block.id, { boardId: board.id, boardTitle: board.title });
      for (const occurrence of expandEvent(block, range)) {
        occurrences.push(occurrence);
      }
    }
  }
  const byDay = groupOccurrencesByDay(occurrences);
  const todayKey = localDayKey(new Date());
  const label =
    view === "month"
      ? formatMonthLabel(anchorParts.year, anchorParts.month)
      : formatWeekLabel(first, last);

  const selectedEvents: DayEventEntry[] = selectedDay
    ? (byDay.get(selectedDay) ?? []).flatMap((entry) => {
        const board = eventBoards.get(entry.occurrence.blockId);
        return board ? [{ ...entry, boardId: board.boardId, boardTitle: board.boardTitle }] : [];
      })
    : [];

  function move(delta: number) {
    animateGrid(delta < 0 ? "previous" : "next");
    setSelectedDay(null);
    if (view === "month") {
      setAnchor((current) => {
        const parts = parseDayKey(current);
        const next = shiftMonth(parts.year, parts.month, delta);
        return dayKeyOf(next.year, next.month, 1);
      });
      return;
    }
    setAnchor((current) => shiftDayKey(current, delta * 7));
  }

  function selectMonth(year: number, month: number) {
    const delta = monthDelta(anchorParts.year, anchorParts.month, year, month);
    if (delta !== 0) move(delta);
  }

  function showToday() {
    animateGrid("fade");
    setSelectedDay(null);
    setAnchor(localDayKey(new Date()));
  }

  function changeView(next: CalendarViewMode) {
    if (next === view) return;
    animateGrid("fade");
    setSelectedDay(null);
    setView(next);
  }

  const swipeHandlers = useCalendarSwipe(move);

  function toggleDay(dayKey: string) {
    setSelectedDay((current) => (current === dayKey ? null : dayKey));
  }

  if (loading) {
    return (
      <section class="calendar">
        <SkeletonLoader
          count={6}
          variant="toolbar"
          class="calendar-toolbar"
          label="Loading calendar controls"
        />
        <SkeletonLoader
          count={42}
          variant="calendar"
          class="calendar-grid calendar-month"
          label="Loading calendar events"
        />
      </section>
    );
  }

  return (
    <section class="calendar">
      <div class="row row-wrap calendar-toolbar">
        <div class="calendar-toolbar-primary">
          <IconButton label="Previous" size="sm" onClick={() => move(-1)}>
            <Icon name="chevron-left" />
          </IconButton>
          {view === "month" ? (
            <CalendarMonthPicker
              year={anchorParts.year}
              month={anchorParts.month}
              label={label}
              onSelect={selectMonth}
            />
          ) : (
            <h2 class="calendar-label">{label}</h2>
          )}
          <IconButton label="Next" size="sm" onClick={() => move(1)}>
            <Icon name="chevron-right" />
          </IconButton>
          <Button variant="secondary" size="sm" onClick={showToday}>
            Today
          </Button>
        </div>
        <div class="calendar-toolbar-secondary">
          <CalendarViewToggle view={view} onChange={changeView} />
          <select
            class="input calendar-filter"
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
          <Button
            variant="primary"
            size="sm"
            class="calendar-new-event"
            onClick={() => setCreating({ dayKey: selectedDay ?? undefined })}
          >
            New event
          </Button>
        </div>
      </div>

      <div class="calendar-grid-viewport">
        <div
          ref={gridRef}
          class={view === "month" ? "calendar-grid calendar-month" : "calendar-grid calendar-week"}
          {...swipeHandlers}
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
            if (day.key === selectedDay) classes.push("is-selected");
            return (
              <div class={classes.join(" ")} key={day.key} onClick={() => toggleDay(day.key)}>
                <span class="calendar-day-number">{day.dayOfMonth}</span>
                <ul class="calendar-events">
                  {dayOccurrences.map(({ occurrence, continued, continues }) => {
                    const board = eventBoards.get(occurrence.blockId);
                    return (
                      <li
                        class={continued ? "calendar-event is-continued" : "calendar-event"}
                        key={`${occurrence.blockId}-${occurrence.start}-${day.key}`}
                      >
                        <span class="calendar-event-time">
                          {continued ? "…" : formatTime(occurrence.start)}
                        </span>
                        <span class="calendar-event-title">
                          {occurrence.title || "Untitled event"}
                        </span>
                        {continues ? <span class="calendar-event-more">→</span> : null}
                        {boardId === "all" && board ? (
                          <span class="calendar-event-board">{board.boardTitle}</span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {selectedDay ? (
        <CalendarDayPanel
          dayKey={selectedDay}
          events={selectedEvents}
          onAddEvent={() => setCreating({ dayKey: selectedDay })}
          onClose={() => setSelectedDay(null)}
        />
      ) : null}

      {selectedDay ? null : (
        <p class="calendar-hint">
          Click a day to see its events and add new ones. Selecting an event in the day list opens
          its board.
        </p>
      )}

      {creating ? (
        <CalendarEventDialog
          boards={boards}
          initialDayKey={creating.dayKey}
          onClose={() => setCreating(null)}
        />
      ) : null}
    </section>
  );
}
