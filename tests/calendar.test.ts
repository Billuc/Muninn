import assert from "node:assert/strict";

import test from "node:test";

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
  yearRange,
} from "../src/data/calendar";

import type { Occurrence } from "../src/data/recurrence";

function occurrence(start: string, blockId = "event-1"): Occurrence {
  return {
    blockId,
    title: "Standup",
    start,
    end: new Date(Date.parse(start) + 30 * 60_000).toISOString(),
    timeZone: "Europe/Paris",
    durationMinutes: 30,
  };
}

test("a month grid is six Monday-based weeks covering the month", () => {
  // 1 March 2026 is a Sunday, so the grid starts on Monday 23 February.
  const grid = monthGrid(2026, 3);

  assert.equal(grid.length, 42);
  assert.equal(grid[0].key, "2026-02-23");
  assert.equal(grid[41].key, "2026-04-05");
  assert.equal(grid[0].inMonth, false);
  assert.equal(grid[6].key, "2026-03-01");
  assert.equal(grid[6].inMonth, true);
  assert.equal(grid[6].dayOfMonth, 1);
  assert.equal(grid.filter((day) => day.inMonth).length, 31);
});

test("a month grid starting on a Monday does not borrow the previous month", () => {
  // 1 June 2026 is a Monday.
  const grid = monthGrid(2026, 6);

  assert.equal(grid[0].key, "2026-06-01");
  assert.equal(grid[0].inMonth, true);
});

test("a week grid is the Monday-to-Sunday week around a day", () => {
  const grid = weekGrid("2026-03-04");

  assert.deepEqual(
    grid.map((day) => day.key),
    [
      "2026-03-02",
      "2026-03-03",
      "2026-03-04",
      "2026-03-05",
      "2026-03-06",
      "2026-03-07",
      "2026-03-08",
    ],
  );
  assert.ok(grid.every((day) => day.inMonth));
});

test("day keys shift across month and year boundaries", () => {
  assert.equal(shiftDayKey("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftDayKey("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftDayKey("2024-03-01", -1), "2024-02-29");
});

test("month shifting rolls the year over", () => {
  assert.deepEqual(shiftMonth(2026, 12, 1), { year: 2027, month: 1 });
  assert.deepEqual(shiftMonth(2026, 1, -1), { year: 2025, month: 12 });
  assert.deepEqual(shiftMonth(2026, 5, 0), { year: 2026, month: 5 });
});

test("month delta selects a distant month in either direction", () => {
  const forward = monthDelta(2026, 5, 2028, 2);
  const backward = monthDelta(2026, 5, 2024, 11);

  assert.equal(forward, 21);
  assert.equal(backward, -18);
  assert.deepEqual(shiftMonth(2026, 5, forward), { year: 2028, month: 2 });
  assert.deepEqual(shiftMonth(2026, 5, backward), { year: 2024, month: 11 });
  assert.equal(monthDelta(2026, 5, 2026, 5), 0);
});

test("year range limits choices to ten years around the displayed year", () => {
  const years = yearRange(2026);

  assert.equal(years.length, 21);
  assert.equal(years[0], 2016);
  assert.equal(years[10], 2026);
  assert.equal(years[years.length - 1], 2036);
});

test("day keys round-trip through parsing and building", () => {
  assert.deepEqual(parseDayKey("2026-03-09"), { year: 2026, month: 3, day: 9 });
  assert.equal(dayKeyOf(2026, 3, 9), "2026-03-09");
  assert.throws(() => parseDayKey("9 March 2026"));
});

test("dayStart returns the first instant of the day in the given zone", () => {
  assert.equal(
    new Date(dayStart("2026-03-02", "Europe/Paris")).toISOString(),
    "2026-03-01T23:00:00.000Z",
  );
  assert.equal(
    new Date(dayStart("2026-03-30", "Europe/Paris")).toISOString(),
    "2026-03-29T22:00:00.000Z",
  );
});

test("localDayKey formats a local date without a UTC shift", () => {
  assert.equal(localDayKey(new Date(2026, 2, 9, 0, 30)), "2026-03-09");
  assert.equal(localDayKey(new Date(2026, 2, 9, 23, 30)), "2026-03-09");
});

test("occurrences are grouped by the day they start on", () => {
  const groups = groupOccurrencesByDay(
    [
      occurrence("2026-03-02T08:00:00.000Z"),
      occurrence("2026-03-02T17:00:00.000Z", "event-2"),
      occurrence("2026-03-03T08:00:00.000Z"),
    ],
    "UTC",
  );

  assert.deepEqual([...groups.keys()], ["2026-03-02", "2026-03-03"]);
  assert.equal(groups.get("2026-03-02")?.length, 2);
  assert.deepEqual(
    groups.get("2026-03-02")?.map((entry) => entry.occurrence.blockId),
    ["event-1", "event-2"],
  );
  assert.ok(groups.get("2026-03-02")?.every((entry) => !entry.continued && !entry.continues));
});

test("a multi-day occurrence lands on every day it covers", () => {
  const offsite: Occurrence = {
    ...occurrence("2026-12-15T09:00:00.000Z"),
    end: "2026-12-17T09:00:00.000Z",
    durationMinutes: 60 * 48,
  };
  const groups = groupOccurrencesByDay([offsite], "Europe/Paris");

  assert.deepEqual([...groups.keys()], ["2026-12-15", "2026-12-16", "2026-12-17"]);
  assert.deepEqual(
    [...groups.values()].map(([entry]) => [entry.continued, entry.continues]),
    [
      [false, true],
      [true, true],
      [true, false],
    ],
  );
});

test("an occurrence ending at midnight does not fill the next day", () => {
  const evening: Occurrence = {
    ...occurrence("2026-12-15T10:00:00.000Z"),
    end: "2026-12-16T00:00:00.000Z",
    durationMinutes: 14 * 60,
  };
  const groups = groupOccurrencesByDay([evening], "UTC");

  assert.deepEqual([...groups.keys()], ["2026-12-15"]);
  assert.equal(groups.get("2026-12-15")?.[0].continues, false);
});

test("a zero-length occurrence stays on its own day", () => {
  const instant: Occurrence = {
    ...occurrence("2026-12-15T10:00:00.000Z"),
    end: "2026-12-15T10:00:00.000Z",
    durationMinutes: 0,
  };
  const groups = groupOccurrencesByDay([instant], "UTC");

  assert.deepEqual([...groups.keys()], ["2026-12-15"]);
  assert.deepEqual(
    groups.get("2026-12-15")?.map((entry) => [entry.continued, entry.continues]),
    [[false, false]],
  );
});

test("grouping uses the zone it is given", () => {
  // 23:30 UTC is already the next day in Paris, still the same day in Los Angeles.
  const groups = groupOccurrencesByDay([occurrence("2026-03-02T23:30:00.000Z")], "Europe/Paris");

  assert.deepEqual([...groups.keys()], ["2026-03-03"]);
});
