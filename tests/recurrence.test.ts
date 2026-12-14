import assert from "node:assert/strict";

import test from "node:test";

import {
  expandEvent,
  formatRecurrence,
  isTimeZone,
  occurrenceKeys,
  supportedTimeZones,
  timeZoneDateKey,
  zonedParts,
  zonedToInstant,
} from "../src/data/recurrence";

import type { EventBlock, RecurrenceRule } from "../src/data/models";

function event(overrides: Partial<EventBlock> = {}): EventBlock {
  return {
    id: "event-1",
    type: "event",
    title: "Standup",
    startsAt: "2026-03-02T08:00:00.000Z",
    timeZone: "Europe/Paris",
    durationMinutes: 30,
    recurrence: null,
    ...overrides,
  };
}

function rule(overrides: Partial<RecurrenceRule> = {}): RecurrenceRule {
  return {
    frequency: "daily",
    interval: 1,
    byWeekday: [],
    end: { kind: "never" },
    exceptions: [],
    ...overrides,
  };
}

/** Local wall clock of an instant in the event zone, as `YYYY-MM-DDTHH:mm`. */
function wallClock(occurrence: { start: string; timeZone: string }): string {
  const parts = zonedParts(Date.parse(occurrence.start), occurrence.timeZone);
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(
    parts.day,
  ).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(
    2,
    "0",
  )}`;
}

test("a one-off event expands to a single occurrence with its duration", () => {
  const occurrences = expandEvent(event({ durationMinutes: 45 }));

  assert.equal(occurrences.length, 1);
  assert.equal(occurrences[0].start, "2026-03-02T08:00:00.000Z");
  assert.equal(occurrences[0].end, "2026-03-02T08:45:00.000Z");
  assert.equal(occurrences[0].title, "Standup");
  assert.equal(occurrences[0].timeZone, "Europe/Paris");
});

test("an invalid startsAt yields no occurrence", () => {
  assert.deepEqual(expandEvent(event({ startsAt: "not a date" })), []);
});

test("daily recurrence keeps the wall clock and honours the interval", () => {
  const occurrences = expandEvent(
    event({ recurrence: rule({ interval: 2, end: { kind: "count", count: 3 } }) }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T09:00",
    "2026-03-04T09:00",
    "2026-03-06T09:00",
  ]);
});

test("weekly recurrence across a DST boundary stays at the same local time", () => {
  // Europe/Paris springs forward on 29 March 2026.
  const occurrences = expandEvent(
    event({
      startsAt: "2026-03-22T08:00:00.000Z",
      recurrence: rule({ frequency: "weekly", end: { kind: "count", count: 3 } }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-22T09:00",
    "2026-03-29T09:00",
    "2026-04-05T09:00",
  ]);
  // The UTC offsets differ, so the instants shift by an hour.
  assert.equal(occurrences[0].start, "2026-03-22T08:00:00.000Z");
  assert.equal(occurrences[1].start, "2026-03-29T07:00:00.000Z");
  assert.equal(occurrences[2].start, "2026-04-05T07:00:00.000Z");
});

test("monthly recurrence clamps 31 January to the end of February", () => {
  const occurrences = expandEvent(
    event({
      startsAt: "2026-01-31T09:00:00.000Z",
      timeZone: "UTC",
      recurrence: rule({ frequency: "monthly", end: { kind: "count", count: 4 } }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-01-31T09:00",
    "2026-02-28T09:00",
    "2026-03-31T09:00",
    "2026-04-30T09:00",
  ]);
});

test("monthly recurrence clamps to 29 February in a leap year", () => {
  const occurrences = expandEvent(
    event({
      startsAt: "2024-01-31T09:00:00.000Z",
      timeZone: "UTC",
      recurrence: rule({ frequency: "monthly", end: { kind: "count", count: 3 } }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2024-01-31T09:00",
    "2024-02-29T09:00",
    "2024-03-31T09:00",
  ]);
});

test("monthly recurrence with an interval keeps the base day of month", () => {
  const occurrences = expandEvent(
    event({
      startsAt: "2026-01-15T09:00:00.000Z",
      timeZone: "UTC",
      recurrence: rule({ frequency: "monthly", interval: 3, end: { kind: "count", count: 3 } }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-01-15T09:00",
    "2026-04-15T09:00",
    "2026-07-15T09:00",
  ]);
});

test("yearly recurrence clamps 29 February to 28 February", () => {
  const occurrences = expandEvent(
    event({
      startsAt: "2024-02-29T09:00:00.000Z",
      timeZone: "UTC",
      recurrence: rule({ frequency: "yearly", end: { kind: "count", count: 5 } }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2024-02-29T09:00",
    "2025-02-28T09:00",
    "2026-02-28T09:00",
    "2027-02-28T09:00",
    "2028-02-29T09:00",
  ]);
});

test("an until date ends the series after that day in the event zone", () => {
  const occurrences = expandEvent(
    event({ recurrence: rule({ end: { kind: "until", date: "2026-03-04" } }) }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T09:00",
    "2026-03-03T09:00",
    "2026-03-04T09:00",
  ]);
});

test("an until date resolves on the event zone, not UTC", () => {
  // 00:30 UTC on 5 March is still 4 March in Los Angeles.
  const occurrences = expandEvent(
    event({
      startsAt: "2026-03-02T08:30:00.000Z",
      timeZone: "America/Los_Angeles",
      recurrence: rule({ end: { kind: "until", date: "2026-03-04" } }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T00:30",
    "2026-03-03T00:30",
    "2026-03-04T00:30",
  ]);
  assert.equal(occurrences.length, 3);
});

test("a count bounds the number of occurrences", () => {
  const occurrences = expandEvent(
    event({ recurrence: rule({ end: { kind: "count", count: 2 } }) }),
  );

  assert.equal(occurrences.length, 2);
});

test("exceptions remove single occurrences from the series", () => {
  const skipped = occurrenceKeys(Date.parse("2026-03-03T08:00:00.000Z"), "Europe/Paris")[2];
  const occurrences = expandEvent(
    event({ recurrence: rule({ end: { kind: "count", count: 4 }, exceptions: [skipped] }) }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T09:00",
    "2026-03-04T09:00",
    "2026-03-05T09:00",
  ]);
});

test("an exception matches on the ISO instant, the local date and the local time", () => {
  const base = event({ recurrence: rule({ end: { kind: "count", count: 3 } }) });
  const [instantKey, dateKey, dateTimeKey] = occurrenceKeys(
    Date.parse("2026-03-03T08:00:00.000Z"),
    "Europe/Paris",
  );

  for (const key of [instantKey, dateKey, dateTimeKey]) {
    const occurrences = expandEvent({
      ...base,
      recurrence: { ...base.recurrence!, exceptions: [key] },
    });
    assert.equal(occurrences.length, 2, `exception ${key} should skip one occurrence`);
  }
});

test("a range limits expansion without materialising the whole series", () => {
  const occurrences = expandEvent(
    event({ recurrence: rule({ frequency: "weekly" }) }),
    { start: Date.parse("2026-04-01T00:00:00.000Z"), end: Date.parse("2026-05-01T00:00:00.000Z") },
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-04-06T09:00",
    "2026-04-13T09:00",
    "2026-04-20T09:00",
    "2026-04-27T09:00",
  ]);
});

test("the same instant lands on a different local date in another zone", () => {
  const start = "2026-03-02T23:30:00.000Z";

  assert.equal(timeZoneDateKey(Date.parse(start), "Europe/Paris"), "2026-03-03");
  assert.equal(timeZoneDateKey(Date.parse(start), "America/Los_Angeles"), "2026-03-02");
  assert.equal(timeZoneDateKey(Date.parse(start), "Asia/Tokyo"), "2026-03-03");
});

test("zonedToInstant round-trips a wall clock through a DST transition", () => {
  const before = zonedToInstant(
    { year: 2026, month: 3, day: 28, hour: 9, minute: 0, second: 0 },
    "Europe/Paris",
  );
  const after = zonedToInstant(
    { year: 2026, month: 3, day: 30, hour: 9, minute: 0, second: 0 },
    "Europe/Paris",
  );

  assert.equal(new Date(before).toISOString(), "2026-03-28T08:00:00.000Z");
  assert.equal(new Date(after).toISOString(), "2026-03-30T07:00:00.000Z");
});

test("supportedTimeZones offers the runtime's zones and is cached", () => {
  const zones = supportedTimeZones();

  assert.ok(zones.length > 100, `expected the full IANA set, got ${zones.length}`);
  assert.ok(zones.includes("Europe/Paris"));
  assert.equal(supportedTimeZones(), zones);
});

test("isTimeZone accepts known zones and rejects the rest", () => {
  assert.equal(isTimeZone("Europe/Paris"), true);
  assert.equal(isTimeZone(" Europe/Paris "), true);
  assert.equal(isTimeZone("UTC"), true);
  assert.equal(isTimeZone("Europe/Nowhere"), false);
  assert.equal(isTimeZone("Euro"), false);
  assert.equal(isTimeZone(""), false);
});

test("weekly recurrence without weekdays repeats on the start weekday", () => {
  const occurrences = expandEvent(
    event({ recurrence: rule({ frequency: "weekly", end: { kind: "count", count: 3 } }) }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T09:00",
    "2026-03-09T09:00",
    "2026-03-16T09:00",
  ]);
});

test("a weekly rule with weekdays repeats on each of them", () => {
  // 2 March 2026 is a Monday.
  const occurrences = expandEvent(
    event({
      recurrence: rule({
        frequency: "weekly",
        byWeekday: [1, 3, 5],
        end: { kind: "count", count: 6 },
      }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T09:00",
    "2026-03-04T09:00",
    "2026-03-06T09:00",
    "2026-03-09T09:00",
    "2026-03-11T09:00",
    "2026-03-13T09:00",
  ]);
});

test("a weekly rule with weekdays and an interval skips whole weeks", () => {
  const occurrences = expandEvent(
    event({
      recurrence: rule({
        frequency: "weekly",
        interval: 2,
        byWeekday: [1, 5],
        end: { kind: "count", count: 4 },
      }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T09:00",
    "2026-03-06T09:00",
    "2026-03-16T09:00",
    "2026-03-20T09:00",
  ]);
});

test("a weekly rule ignores weekdays that fall before the start date", () => {
  // Started on a Friday, only Mondays selected.
  const occurrences = expandEvent(
    event({
      startsAt: "2026-03-06T08:00:00.000Z",
      recurrence: rule({
        frequency: "weekly",
        byWeekday: [1],
        end: { kind: "count", count: 2 },
      }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), ["2026-03-09T09:00", "2026-03-16T09:00"]);
});

test("a daily rule keeps only the selected weekdays", () => {
  const occurrences = expandEvent(
    event({
      recurrence: rule({
        frequency: "daily",
        byWeekday: [1, 3, 5],
        end: { kind: "count", count: 4 },
      }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T09:00",
    "2026-03-04T09:00",
    "2026-03-06T09:00",
    "2026-03-09T09:00",
  ]);
});

test("weekdays are normalised: deduplicated, sorted and range-checked", () => {
  const occurrences = expandEvent(
    event({
      recurrence: rule({
        frequency: "weekly",
        byWeekday: [5, 1, 1, 9, 0, -3],
        end: { kind: "count", count: 4 },
      }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-02T09:00",
    "2026-03-06T09:00",
    "2026-03-09T09:00",
    "2026-03-13T09:00",
  ]);
});

test("weekly weekdays keep the wall clock across a DST boundary", () => {
  // Sundays at 09:00 Paris, across the spring-forward transition on 29 March.
  const occurrences = expandEvent(
    event({
      startsAt: "2026-03-22T08:00:00.000Z",
      recurrence: rule({
        frequency: "weekly",
        byWeekday: [7],
        end: { kind: "count", count: 3 },
      }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-03-22T09:00",
    "2026-03-29T09:00",
    "2026-04-05T09:00",
  ]);
  assert.equal(occurrences[1].start, "2026-03-29T07:00:00.000Z");
});

test("months and years ignore weekdays", () => {
  const occurrences = expandEvent(
    event({
      startsAt: "2026-01-15T09:00:00.000Z",
      timeZone: "UTC",
      recurrence: rule({
        frequency: "monthly",
        byWeekday: [1],
        end: { kind: "count", count: 3 },
      }),
    }),
  );

  assert.deepEqual(occurrences.map(wallClock), [
    "2026-01-15T09:00",
    "2026-02-15T09:00",
    "2026-03-15T09:00",
  ]);
});

test("formatRecurrence describes the weekdays", () => {
  assert.equal(
    formatRecurrence(rule({ frequency: "weekly", byWeekday: [1, 3, 5] })),
    "Every week on Mon, Wed, Fri",
  );
  assert.equal(
    formatRecurrence(rule({ frequency: "daily", byWeekday: [6, 7], end: { kind: "never" } })),
    "Every day on Sat, Sun",
  );
  assert.equal(
    formatRecurrence(rule({ frequency: "monthly", byWeekday: [1] })),
    "Every month",
  );
});

test("formatRecurrence describes the rule", () => {
  assert.equal(formatRecurrence(null), "One-off");
  assert.equal(formatRecurrence(rule()), "Every day");
  assert.equal(formatRecurrence(rule({ frequency: "weekly", interval: 2 })), "Every 2 weeks");
  assert.equal(
    formatRecurrence(rule({ frequency: "monthly", end: { kind: "count", count: 3 } })),
    "Every month, 3 occurrences",
  );
  assert.equal(
    formatRecurrence(rule({ frequency: "yearly", end: { kind: "until", date: "2030-01-01" } })),
    "Every year until 2030-01-01",
  );
});
