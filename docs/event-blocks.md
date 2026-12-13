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
- Monthly and yearly steps clamp to the end of the target month: 31 January plus one month is
  28 or 29 February, and 29 February plus one year is 28 February.
- `end` is `{ kind: "never" }`, `{ kind: "until"; date }` or `{ kind: "count"; count }`.
  `until` takes a calendar date, which ends at the last instant of that date in the event's
  zone (a full ISO instant is also accepted).
- `count` is the number of occurrences the rule generates, before `exceptions` are removed, the
  same way an iCalendar `EXDATE` works. A skipped occurrence still uses up a count.
- `exceptions` entries match an occurrence by ISO instant, by the event zone's calendar date
  (`YYYY-MM-DD`), or by its local date and time of day (`YYYY-MM-DDTHH:mm`). A date entry
  therefore skips every occurrence that lands on that date.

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
- Occurrences are placed on the day they start, on the viewer's wall clock, and times are shown
  in the viewer's zone. An event created in another zone can therefore appear on a different
  calendar day than its own zone's date.

## Not in scope

- All-day events (a date with no time).
- Reminders and notifications: the build is a static client-side app with no server, so this
  would only fire while a tab is open.
- Tab-local vs. cross-time-zone display preferences; the calendar always renders in the
  viewer's zone.
