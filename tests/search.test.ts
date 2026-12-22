import assert from "node:assert/strict";

import test from "node:test";

import { searchBoards, searchSnippet } from "../src/data/search";

import type { Board, Block } from "../src/data/models";

function board(id: string, title: string, blocks: Block[] = []): Board {
  return { id, title, blocks, createdAt: 100, updatedAt: 100, favorite: false };
}

test("searchBoards returns no results for an empty or whitespace query", () => {
  const boards = [board("b1", "Trip to Paris")];

  assert.deepEqual(searchBoards(boards, ""), []);
  assert.deepEqual(searchBoards(boards, "   "), []);
});

test("searchBoards matches board titles case-insensitively", () => {
  const boards = [board("b1", "Trip to Paris"), board("b2", "Weekly planner")];

  const results = searchBoards(boards, "PARIS");

  assert.equal(results.length, 1);
  assert.equal(results[0].board.id, "b1");
  assert.deepEqual(results[0].matches, [
    { kind: "board-title", label: "Board title", blockId: null, snippet: "Trip to Paris" },
  ]);
});

test("searchBoards matches note text and reports the block id", () => {
  const boards = [
    board("b1", "Trip", [{ id: "n1", type: "note", text: "Flight AF1234 departs at 08:30" }]),
  ];

  const results = searchBoards(boards, "af1234");

  assert.equal(results.length, 1);
  assert.deepEqual(results[0].matches, [
    {
      kind: "note",
      label: "Note",
      blockId: "n1",
      snippet: "Flight AF1234 departs at 08:30",
    },
  ]);
});

test("searchBoards matches individual to-do items only", () => {
  const boards = [
    board("b1", "Trip", [
      {
        id: "t1",
        type: "todo",
        items: [
          { id: "i1", text: "Book hotel near Eiffel Tower", completed: true },
          { id: "i2", text: "Buy metro card", completed: false },
          { id: "i3", text: "Visit the Eiffel Tower at night", completed: false },
        ],
      },
    ]),
  ];

  const results = searchBoards(boards, "eiffel");

  assert.equal(results.length, 1);
  assert.equal(results[0].matches.length, 2);
  assert.deepEqual(
    results[0].matches.map((match) => match.snippet),
    ["Book hotel near Eiffel Tower", "Visit the Eiffel Tower at night"],
  );
  for (const match of results[0].matches) {
    assert.equal(match.kind, "todo");
    assert.equal(match.label, "To-do item");
    assert.equal(match.blockId, "t1");
  }
});

test("searchBoards matches event titles", () => {
  const boards = [
    board("b1", "Trip", [
      {
        id: "e1",
        type: "event",
        title: "Flight to Paris",
        startsAt: "2026-01-01T08:30:00.000Z",
        timeZone: "Europe/Paris",
        durationMinutes: 120,
        recurrence: null,
      },
    ]),
  ];

  const results = searchBoards(boards, "flight");

  assert.equal(results.length, 1);
  assert.deepEqual(results[0].matches, [
    { kind: "event", label: "Event", blockId: "e1", snippet: "Flight to Paris" },
  ]);
});

test("searchBoards groups matches by board and omits boards without matches", () => {
  const boards = [
    board("b1", "Paris", [{ id: "n1", type: "note", text: "paris packing list" }]),
    board("b2", "Work", [{ id: "n2", type: "note", text: "nothing relevant" }]),
    board("b3", "Paris 2", []),
  ];

  const results = searchBoards(boards, "paris");

  assert.deepEqual(
    results.map((result) => result.board.id),
    ["b1", "b3"],
  );
  assert.equal(results[0].matches.length, 2);
  assert.equal(results[0].matches[0].kind, "board-title");
  assert.equal(results[1].matches.length, 1);
});

test("searchBoards does not search media or code blocks", () => {
  const boards = [
    board("b1", "Trip", [
      { id: "m1", type: "media", mediaIds: ["paris"] },
      { id: "c1", type: "code", language: "javascript", code: "const paris = 1;" },
    ]),
  ];

  assert.deepEqual(searchBoards(boards, "paris"), []);
});

test("searchSnippet flattens multi-line text", () => {
  assert.equal(searchSnippet("line one\nline two", "two"), "line one line two");
});

test("searchSnippet adds ellipses around a match in long text", () => {
  const text = `${"a".repeat(100)} needle ${"b".repeat(100)}`;

  const snippet = searchSnippet(text, "needle");

  assert.equal(snippet.startsWith("…"), true);
  assert.equal(snippet.endsWith("…"), true);
  assert.equal(snippet.includes("needle"), true);
  assert.ok(snippet.length < text.length);
});

test("searchSnippet does not add ellipses when the text fits", () => {
  assert.equal(searchSnippet("short needle text", "needle"), "short needle text");
});

test("searchSnippet returns the flattened text when there is no match", () => {
  assert.equal(searchSnippet("hello world", "absent"), "hello world");
});
