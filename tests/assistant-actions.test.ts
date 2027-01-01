import assert from "node:assert/strict";
import test from "node:test";

import { parseAssistantActions, parseAssistantRequest } from "../src/services/assistantActions";
import { ASSISTANT_RESPONSE_FORMAT } from "../src/services/assistantSchema";

const request = {
  prompt: "  Plan my trip  ",
  board: { id: " board ", title: " Trip " },
  now: "2027-04-05T08:00:00Z",
  timeZone: " Europe/Paris ",
};

test("assistant response format uses a strict custom JSON schema", () => {
  assert.equal(ASSISTANT_RESPONSE_FORMAT.type, "json_schema");
  assert.equal(ASSISTANT_RESPONSE_FORMAT.json_schema.name, "muninn_assistant_actions");
  assert.equal(ASSISTANT_RESPONSE_FORMAT.json_schema.strict, true);
  assert.equal(ASSISTANT_RESPONSE_FORMAT.json_schema.schema.additionalProperties, false);
});

test("validation normalizes every supported assistant action", () => {
  const actions = parseAssistantActions({
    actions: [
      { type: "create_board", title: " Trip " },
      { type: "add_note", boardId: " board ", title: " ", text: " Pack adapters " },
      { type: "create_todo", boardId: " board ", text: " Book train " },
      {
        type: "schedule_event",
        boardId: " board ",
        title: " Dinner ",
        startsAt: "2027-04-05T10:30:00+02:00",
        timeZone: " Europe/Paris ",
        durationMinutes: 90,
      },
    ],
  });

  assert.deepEqual(actions, [
    { type: "create_board", title: "Trip" },
    { type: "add_note", boardId: "board", title: "", text: "Pack adapters" },
    { type: "create_todo", boardId: "board", text: "Book train" },
    {
      type: "schedule_event",
      boardId: "board",
      title: "Dinner",
      startsAt: "2027-04-05T08:30:00.000Z",
      timeZone: "Europe/Paris",
      durationMinutes: 90,
    },
  ]);
});

test("validation rejects missing, extra, and invalid action fields", () => {
  const invalid: unknown[] = [
    null,
    {},
    { actions: [] },
    { actions: [{ type: "unknown" }] },
    { actions: [{ type: "create_board" }] },
    { actions: [{ type: "create_board", title: "Trip", extra: true }] },
    { actions: [{ type: "add_note", boardId: "board", title: "", text: " " }] },
    { actions: [{ type: "create_todo", boardId: "", text: "Task" }] },
    {
      actions: [
        {
          type: "schedule_event",
          boardId: "board",
          title: "Dinner",
          startsAt: "not-a-date",
          timeZone: "Europe/Paris",
          durationMinutes: 60,
        },
      ],
    },
    {
      actions: [
        {
          type: "schedule_event",
          boardId: "board",
          title: "Dinner",
          startsAt: "2027-04-05T10:30:00",
          timeZone: "Europe/Paris",
          durationMinutes: 60,
        },
      ],
    },
    {
      actions: [
        {
          type: "schedule_event",
          boardId: "board",
          title: "Dinner",
          startsAt: "2027-02-30T10:30:00Z",
          timeZone: "Europe/Paris",
          durationMinutes: 60,
        },
      ],
    },
    {
      actions: [
        {
          type: "schedule_event",
          boardId: "board",
          title: "Dinner",
          startsAt: "2027-04-05T10:30:00Z",
          timeZone: "Mars/Olympus",
          durationMinutes: 60,
        },
      ],
    },
    {
      actions: [
        {
          type: "schedule_event",
          boardId: "board",
          title: "Dinner",
          startsAt: "2027-04-05T10:30:00Z",
          timeZone: "UTC",
          durationMinutes: 0,
        },
      ],
    },
  ];

  for (const value of invalid) assert.throws(() => parseAssistantActions(value));
});

test("validation bounds the action count and request context", () => {
  const actions = Array.from({ length: 9 }, () => ({ type: "create_board", title: "Trip" }));
  assert.throws(() => parseAssistantActions({ actions }));
  assert.deepEqual(parseAssistantRequest(request), {
    prompt: "Plan my trip",
    board: { id: "board", title: "Trip" },
    now: "2027-04-05T08:00:00.000Z",
    timeZone: "Europe/Paris",
  });
  assert.throws(() => parseAssistantRequest({ ...request, prompt: " " }));
  assert.throws(() => parseAssistantRequest({ ...request, board: { id: "board" } }));
  assert.throws(() => parseAssistantRequest({ ...request, timeZone: "invalid" }));
});
