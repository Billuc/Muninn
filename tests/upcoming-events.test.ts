import assert from "node:assert/strict";

import test from "node:test";

import { collectUpcomingEvents } from "../src/data/storage";

import type { Board, EventBlock } from "../src/data/models";

const NOW = Date.parse("2026-03-02T08:00:00.000Z");
const DAY_MS = 86_400_000;

function eventBlock(overrides: Partial<EventBlock> = {}): EventBlock {
  return {
    id: "event-1",
    type: "event",
    title: "Standup",
    startsAt: "2026-03-02T09:00:00.000Z",
    timeZone: "UTC",
    durationMinutes: 30,
    recurrence: null,
    ...overrides,
  };
}

function board(id: string, blocks: Board["blocks"]): Board {
  return {
    id,
    title: `Board ${id}`,
    blocks,
    createdAt: NOW,
    updatedAt: NOW,
    favorite: false,
    tags: [],
  };
}

test("collectUpcomingEvents returns a one-off event inside the window", () => {
  const boards = [board("a", [eventBlock({ startsAt: "2026-03-03T09:00:00.000Z" })])];

  const events = collectUpcomingEvents(boards, 5, 30, NOW);

  assert.equal(events.length, 1);
  assert.equal(events[0].title, "Standup");
  assert.equal(events[0].boardId, "a");
  assert.equal(events[0].boardTitle, "Board a");
});

test("collectUpcomingEvents ignores events beyond the window", () => {
  const boards = [board("a", [eventBlock({ startsAt: "2026-05-01T09:00:00.000Z" })])];

  assert.equal(collectUpcomingEvents(boards, 5, 30, NOW).length, 0);
});

test("collectUpcomingEvents ignores events in the past", () => {
  const boards = [board("a", [eventBlock({ startsAt: "2026-02-01T09:00:00.000Z" })])];

  assert.equal(collectUpcomingEvents(boards, 5, 30, NOW).length, 0);
});

test("collectUpcomingEvents orders occurrences soonest first across boards", () => {
  const boards = [
    board("a", [eventBlock({ id: "e1", startsAt: "2026-03-05T09:00:00.000Z" })]),
    board("b", [eventBlock({ id: "e2", startsAt: "2026-03-03T09:00:00.000Z" })]),
    board("c", [eventBlock({ id: "e3", startsAt: "2026-03-04T09:00:00.000Z" })]),
  ];

  const events = collectUpcomingEvents(boards, 5, 30, NOW);

  assert.deepEqual(
    events.map((e) => e.blockId),
    ["e2", "e3", "e1"],
  );
});

test("collectUpcomingEvents caps the result at the limit", () => {
  const blocks = Array.from({ length: 10 }, (_, i) =>
    eventBlock({
      id: `e${i}`,
      startsAt: new Date(NOW + (i + 1) * DAY_MS).toISOString(),
    }),
  );
  const boards = [board("a", blocks)];

  const events = collectUpcomingEvents(boards, 5, 30, NOW);

  assert.equal(events.length, 5);
});

test("collectUpcomingEvents expands a recurring event into multiple occurrences", () => {
  const boards = [
    board("a", [
      eventBlock({
        startsAt: "2026-03-02T09:00:00.000Z",
        recurrence: {
          frequency: "daily",
          interval: 1,
          byWeekday: [],
          end: { kind: "count", count: 3 },
          exceptions: [],
        },
      }),
    ]),
  ];

  const events = collectUpcomingEvents(boards, 5, 30, NOW);

  assert.equal(events.length, 3);
  assert.deepEqual(
    events.map((e) => e.start),
    ["2026-03-02T09:00:00.000Z", "2026-03-03T09:00:00.000Z", "2026-03-04T09:00:00.000Z"],
  );
});

test("collectUpcomingEvents skips non-event blocks", () => {
  const boards = [
    board("a", [
      { id: "n1", type: "note", text: "hello" },
      { id: "t1", type: "todo", items: [] },
    ]),
  ];

  assert.equal(collectUpcomingEvents(boards, 5, 30, NOW).length, 0);
});
