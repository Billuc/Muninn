import assert from "node:assert/strict";
import test from "node:test";

import { moveItemToIndex } from "../src/data/reorder";

const blocks = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

test("moveItemToIndex moves an item forward without mutating the input", () => {
  const result = moveItemToIndex(blocks, "b", 3);

  assert.deepEqual(
    result.map((block) => block.id),
    ["a", "c", "d", "b"],
  );
  assert.deepEqual(
    blocks.map((block) => block.id),
    ["a", "b", "c", "d"],
  );
});

test("moveItemToIndex moves an item backward", () => {
  const result = moveItemToIndex(blocks, "d", 1);

  assert.deepEqual(
    result.map((block) => block.id),
    ["a", "d", "b", "c"],
  );
});

test("moveItemToIndex returns the input for a no-op or invalid move", () => {
  assert.equal(moveItemToIndex(blocks, "b", 1), blocks);
  assert.equal(moveItemToIndex(blocks, "missing", 1), blocks);
  assert.equal(moveItemToIndex(blocks, "b", -1), blocks);
  assert.equal(moveItemToIndex(blocks, "b", blocks.length), blocks);
});
