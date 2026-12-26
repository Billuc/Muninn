import assert from "node:assert/strict";
import test from "node:test";
import {
  eventTimingInstants,
  eventTimingOf,
  isEventEndValid,
  isEventTimingValid,
} from "../src/data/eventTiming";
import type { EventTimingDraft } from "../src/data/eventTiming";

function draft(overrides: Partial<EventTimingDraft> = {}): EventTimingDraft {
  return {
    date: "2026-12-26",
    time: "20:00",
    endDate: "2026-12-26",
    endTime: "21:00",
    timeZone: "UTC",
    ...overrides,
  };
}

test("event timing derives end fields across midnight", () => {
  assert.deepEqual(eventTimingOf(Date.parse("2026-12-26T23:30:00.000Z"), 120, "UTC"), {
    date: "2026-12-26",
    time: "23:30",
    endDate: "2026-12-27",
    endTime: "01:30",
  });
});

test("event timing calculates duration from the end date and time", () => {
  const timing = eventTimingInstants(
    draft({ time: "20:30", endDate: "2026-12-27", endTime: "01:30" }),
  );

  assert.equal(timing.startsAt, Date.parse("2026-12-26T20:30:00.000Z"));
  assert.equal(timing.endsAt, Date.parse("2026-12-27T01:30:00.000Z"));
  assert.equal(timing.durationMinutes, 300);
});

test("event timing round-trips a stored duration in the event zone", () => {
  const timing = eventTimingOf(Date.parse("2026-12-26T19:30:00.000Z"), 60, "Europe/Paris");

  assert.deepEqual(timing, {
    date: "2026-12-26",
    time: "20:30",
    endDate: "2026-12-26",
    endTime: "21:30",
  });
  const instants = eventTimingInstants({ ...timing, timeZone: "Europe/Paris" });
  assert.equal(instants.startsAt, Date.parse("2026-12-26T19:30:00.000Z"));
  assert.equal(instants.durationMinutes, 60);
});

test("event timing rejects incomplete, backwards, and invalid-zone ranges", () => {
  assert.equal(isEventEndValid(draft({ endTime: "" })), false);
  assert.equal(isEventEndValid(draft({ endTime: "19:59" })), false);
  assert.equal(isEventEndValid(draft({ endTime: "20:00" })), true);
  assert.equal(isEventTimingValid(draft({ timeZone: "Invalid/Zone" })), false);
});
