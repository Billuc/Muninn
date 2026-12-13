import assert from "node:assert/strict";

import test from "node:test";

import { sortBoards } from "../src/data/storage";

import type { Board } from "../src/data/models";

function board(id: string, updatedAt: number, favorite = false): Board {
  return {
    id,
    title: id,
    blocks: [],
    createdAt: updatedAt,
    updatedAt,
    favorite,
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
