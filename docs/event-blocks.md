# Event blocks and the calendar

An event is a block like a note, to-do list or media gallery, but it carries a single event
plus an optional recurrence rule and also shows up on the calendar page.

## Storage

One block is one series. Occurrences are expanded on read and never written to IndexedDB, so
editing a block edits the whole series. Nothing here needs a schema migration: blocks live
inside the board document.

```ts
interface EventBlock {
  id: string;
  type: "event";
  title: string;
  startsAt: string; // ISO instant
  timeZone: string; // IANA zone, e.g. "Europe/Paris"
  durationMinutes: number;
  recurrence: RecurrenceRule | null;
  reminderMinutes?: number;
}
```

`startsAt` is an absolute instant and `timeZone` is the zone the time was entered in. Expansion
adds each step on the wall clock of that zone, so a 09:00 Paris event is still 09:00 Paris after
the clocks change, and a viewer elsewhere still sees the same instant.

The editor suggests every zone the runtime reports, through
`Intl.supportedValuesOf("timeZone")` (418 entries on current engines, with a short fallback list
for engines that do not implement it), and refuses to save a zone it cannot format.

## Recurrence rules

`src/data/recurrence.ts` expands a rule over an optional range.

- `frequency` is `daily`, `weekly`, `monthly` or `yearly`, stepped by `interval` (at least 1).
- `byWeekday` lists ISO weekdays (1 is Monday, 7 is Sunday), deduplicated and range-checked on
  read. It follows iCalendar `BYDAY`: a **weekly** rule repeats on each listed day, with the
  interval counting whole weeks, while a **daily** rule keeps only the listed days — roughly
  `FREQ=DAILY;BYDAY=MO,WE,FR`. An empty list means no weekday constraint; monthly and yearly
  rules ignore it. Anything before `startsAt` is not an occurrence, so a selected Monday in the
  start week of an event that begins on a Friday is skipped.
- Monthly and yearly steps clamp to the end of the target month: 31 January plus one month is
  28 or 29 February, and 29 February plus one year is 28 February.
- `end` is `{ kind: "never" }`, `{ kind: "until"; date }` or `{ kind: "count"; count }`.
  `until` takes a calendar date, which ends at the last instant of that date in the event's
  zone (a full ISO instant is also accepted).
- `count` is the number of occurrences the rule generates — after `byWeekday` has been applied,
  before `exceptions` are removed, the same way an iCalendar `EXDATE` works. A skipped
  occurrence still uses up a count.
- `exceptions` entries match an occurrence by ISO instant, by the event zone's calendar date
  (`YYYY-MM-DD`), or by its local date and time of day (`YYYY-MM-DDTHH:mm`). A date entry
  therefore skips every occurrence that lands on that date. The field stays in the model and in
  expansion, but the block editor no longer offers it: the weekday picker replaced the
  skip-occurrence buttons, so a skip has to be written into the rule directly.

Editing and deleting apply to the whole series; there is no "this occurrence only" scope.
`exceptions` is a rule feature, not an edit scope.

## Calendar

`/calendar` (`src/pages/calendar.tsx`, island `src/islands/CalendarView.tsx`) renders a month
grid or a week grid, expanding every event block into the visible range.

- **Scope:** the calendar shows events from **all boards**, each labelled with its board name.
  A board picker narrows the view to one board; it is not bound to the board you came from,
  because the page has no board id.
- Weeks start on Monday and the month grid is always six weeks, so the layout does not jump
  between months.
- Days come from the viewer's wall clock, and times are shown in the viewer's zone. An event
  created in another zone can therefore appear on a different calendar day than its own zone's
  date.
- A **multi-day occurrence appears on every day it covers**, not only the day it starts: a
  15-17 December offsite fills all three cells. Continuation days show `…` in place of the
  start time, a dashed accent, and `→` on the title while the event runs on. An occurrence
  ending exactly at midnight does not fill the next day. The grid expands events that start up
  to 31 days before its first cell, so one that began earlier still reaches into view.

## Not in scope

- All-day events (a date with no time).
- Local notification scheduling. Optional reminders are exported through
  [CalDAV sync](caldav-sync.md) and displayed by the user's external calendar app.
- Tab-local vs. cross-time-zone display preferences; the calendar always renders in the
  viewer's zone.
