import assert from "node:assert/strict";
import test from "node:test";

import {
  BLOCK_TYPE_ICONS,
  BLOCK_TYPE_LABELS,
  blockSummary,
  blockTitle,
} from "../src/data/blockPresentation";
import type { Block } from "../src/data/models";

const blocks: Block[] = [
  { id: "note", type: "note", text: "First line\nSecond line" },
  {
    id: "todo",
    type: "todo",
    items: [
      { id: "done", text: "Done", completed: true },
      { id: "next", text: "Next task", completed: false },
    ],
  },
  { id: "media", type: "media", mediaIds: [] },
  {
    id: "event",
    type: "event",
    title: "Flight",
    startsAt: "2026-01-01T10:00:00.000Z",
    timeZone: "UTC",
    durationMinutes: 60,
    recurrence: null,
  },
  { id: "code", type: "code", language: "ts", code: "const answer = 42;\nconsole.log(answer);" },
];

test("BLOCK_TYPE_LABELS names every block type", () => {
  assert.deepEqual(
    blocks.map((block) => BLOCK_TYPE_LABELS[block.type]),
    ["Note block", "To-do list", "Media block", "Event block", "Code block"],
  );
});

test("BLOCK_TYPE_ICONS gives an icon to every block type", () => {
  assert.deepEqual(
    blocks.map((block) => BLOCK_TYPE_ICONS[block.type]),
    ["✎", "☑", "▧", "▦", "</>"],
  );
});

test("blockTitle returns the trimmed title, or an empty string when untitled", () => {
  assert.equal(
    blockTitle({ id: "titled", type: "note", title: "  Groceries  ", text: "Milk" }),
    "Groceries",
  );
  assert.equal(blockTitle({ id: "untitled", type: "note", text: "Milk" }), "");
  assert.equal(blockTitle({ id: "blank", type: "todo", title: "   ", items: [] }), "");
  assert.equal(
    blockTitle({
      id: "event",
      type: "event",
      title: "Flight",
      startsAt: "2026-01-01T10:00:00.000Z",
      timeZone: "UTC",
      durationMinutes: 60,
      recurrence: null,
    }),
    "Flight",
  );
});

test("blockSummary provides a short distinguishing label for each block", () => {
  assert.deepEqual(blocks.map(blockSummary), [
    "First line",
    "2 items · Next task",
    "No media",
    "Flight",
    "ts · const answer = 42;",
  ]);
  assert.equal(blockSummary({ id: "empty", type: "note", text: "\n" }), "Empty note");
  assert.equal(blockSummary({ id: "empty", type: "todo", items: [] }), "No to-dos");
});
