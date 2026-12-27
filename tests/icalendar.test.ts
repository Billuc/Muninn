import assert from "node:assert/strict";
import test from "node:test";

import { serializeCalendar, serializeVEvent } from "../src/data/icalendar";
import type { EventBlock } from "../src/data/models";

const NOW = Date.parse("2025-01-01T00:00:00.000Z");

function makeEvent(patch: Partial<EventBlock> = {}): EventBlock {
  return {
    id: "event-1",
    type: "event",
    title: "Planning",
    startsAt: "2025-01-15T09:30:00.000Z",
    timeZone: "Europe/Paris",
    durationMinutes: 90,
    recurrence: null,
    ...patch,
  };
}

test("serializes an event with escaped text, zoned start, duration and VALARM", () => {
  const title = "Planning, review; Q1\nRoom A";
  const result = serializeVEvent(makeEvent({ title, reminderMinutes: 15 }), NOW);

  assert.equal(
    result,
    [
      "BEGIN:VEVENT",
      "UID:event-1",
      "DTSTAMP:20250101T000000Z",
      "SUMMARY:Planning\\, review\\; Q1\\nRoom A",
      "DTSTART;TZID=Europe/Paris:20250115T103000",
      "DURATION:PT1H30M",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Planning\\, review\\; Q1\\nRoom A",
      "TRIGGER:-PT15M",
      "END:VALARM",
      "END:VEVENT",
      "",
    ].join("\r\n"),
  );
  assert.ok(serializeCalendar(makeEvent(), NOW).startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0"));
  assert.ok(serializeCalendar(makeEvent(), NOW).endsWith("END:VCALENDAR\r\n"));
});

test("serializes recurrence, exceptions, inclusive UNTIL and a zero-minute alarm", () => {
  const result = serializeVEvent(
    makeEvent({
      reminderMinutes: 0,
      recurrence: {
        frequency: "weekly",
        interval: 2,
        byWeekday: [5, 1, 1, 9],
        end: { kind: "until", date: "2025-06-30" },
        exceptions: ["2025-01-20", "2025-01-21T10:30", "2025-01-22T09:30:00.000Z"],
      },
    }),
    NOW,
  );

  assert.match(result, /RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,FR;UNTIL=20250630T215959Z/);
  assert.match(result, /EXDATE;TZID=Europe\/Paris:20250120T103000/);
  assert.match(result, /EXDATE;TZID=Europe\/Paris:20250121T103000/);
  assert.match(result, /EXDATE:20250122T093000Z/);
  assert.match(result, /TRIGGER:PT0M/);
});

test("serializes counted recurrence and day-length durations", () => {
  const result = serializeVEvent(
    makeEvent({
      durationMinutes: 1563,
      recurrence: {
        frequency: "monthly",
        interval: 1,
        byWeekday: [],
        end: { kind: "count", count: 4 },
        exceptions: [],
      },
    }),
    NOW,
  );

  assert.match(result, /DURATION:P1DT2H3M/);
  assert.match(result, /RRULE:FREQ=MONTHLY;COUNT=4/);
  assert.doesNotMatch(result, /BEGIN:VALARM/);
});

test("folds content lines to 75 UTF-8 octets without splitting characters", () => {
  const title = "Réunion 📅 ".repeat(20);
  const result = serializeVEvent(makeEvent({ title }), NOW);
  const lines = result.split("\r\n").filter(Boolean);

  for (const line of lines) {
    assert.ok(new TextEncoder().encode(line).length <= 75);
  }
  assert.ok(result.replace(/\r\n /g, "").includes("SUMMARY:Réunion 📅"));
});
