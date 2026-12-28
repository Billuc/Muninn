import assert from "node:assert/strict";

import test from "node:test";

import { boardDeletionMessage, sortBoards } from "../src/data/storage";

import type { Board } from "../src/data/models";

function board(id: string, updatedAt: number, favorite = false): Board {
  return {
    id,
    title: id,
    blocks: [],
    createdAt: updatedAt,
    updatedAt,
    favorite,
    tags: [],
  };
}

test("sortBoards puts favorites first, then the rest, each by updatedAt descending", () => {
  const boards = [
    board("old", 100),
    board("recent", 400),
    board("starred-old", 200, true),
    board("starred-recent", 300, true),
    board("middle", 500),
  ];

  assert.deepEqual(
    sortBoards(boards).map((item) => item.id),
    ["starred-recent", "starred-old", "middle", "recent", "old"],
  );
});

test("sortBoards treats an explicit false favorite as not favorite", () => {
  const boards = [board("plain", 200, false), board("starred", 100, true)];

  assert.deepEqual(
    sortBoards(boards).map((item) => item.id),
    ["starred", "plain"],
  );
});

test("sortBoards leaves the input array untouched", () => {
  const boards = [board("a", 100), board("b", 200)];

  sortBoards(boards);

  assert.deepEqual(
    boards.map((item) => item.id),
    ["a", "b"],
  );
});

test("boardDeletionMessage names the board and warns it cannot be undone", () => {
  assert.equal(
    boardDeletionMessage(board("trip", 100)),
    'Delete board "trip"? This cannot be undone.',
  );
});

test("boardDeletionMessage does not mention media when the board has none", () => {
  const withBlocks = {
    ...board("notes", 100),
    blocks: [
      { id: "b1", type: "note" as const, text: "hello" },
      { id: "b2", type: "todo" as const, items: [] },
    ],
  };

  assert.equal(boardDeletionMessage(withBlocks), 'Delete board "notes"? This cannot be undone.');
});

test("boardDeletionMessage mentions a single media file", () => {
  const withMedia = {
    ...board("trip", 100),
    blocks: [{ id: "b1", type: "media" as const, mediaIds: ["m1"] }],
  };

  assert.equal(
    boardDeletionMessage(withMedia),
    'Delete board "trip" and its media file? This cannot be undone.',
  );
});

test("boardDeletionMessage counts media files across several media blocks", () => {
  const withMedia = {
    ...board("trip", 100),
    blocks: [
      { id: "b1", type: "media" as const, mediaIds: ["m1", "m2"] },
      { id: "b2", type: "note" as const, text: "hello" },
      { id: "b3", type: "media" as const, mediaIds: ["m3"] },
    ],
  };

  assert.equal(
    boardDeletionMessage(withMedia),
    'Delete board "trip" and its 3 media files? This cannot be undone.',
  );
});

test("boardDeletionMessage ignores empty media blocks", () => {
  const withEmptyMedia = {
    ...board("trip", 100),
    blocks: [{ id: "b1", type: "media" as const, mediaIds: [] }],
  };

  assert.equal(boardDeletionMessage(withEmptyMedia), 'Delete board "trip"? This cannot be undone.');
});
