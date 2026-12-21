import assert from "node:assert/strict";
import test from "node:test";

import {
  advanceReorderTarget,
  moveItemToIndex,
  moveReorderTarget,
  reorderScrollBoundary,
  shouldUseCompactPreview,
} from "../src/data/reorder";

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

test("shouldUseCompactPreview only compacts labeled items taller than the preview area", () => {
  assert.equal(shouldUseCompactPreview(500, 720, true), false);
  assert.equal(shouldUseCompactPreview(541, 720, true), true);
  assert.equal(shouldUseCompactPreview(1000, 720, false), false);
  assert.equal(shouldUseCompactPreview(221, 400, true), true);
});

test("moveReorderTarget moves one position and clamps at both ends", () => {
  assert.equal(moveReorderTarget(1, 4, -1), 0);
  assert.equal(moveReorderTarget(1, 4, 1), 2);
  assert.equal(moveReorderTarget(0, 4, -1), 0);
  assert.equal(moveReorderTarget(3, 4, 1), 3);
});

test("advanceReorderTarget accumulates small scroll deltas into a move", () => {
  const initial = { targetIndex: 1, remainder: 0 };
  const partial = advanceReorderTarget(initial, 4, 40);
  assert.deepEqual(partial, { targetIndex: 1, remainder: 40 });
  assert.deepEqual(advanceReorderTarget(partial, 4, 24), { targetIndex: 2, remainder: 0 });
});

test("advanceReorderTarget resets a partial delta when scroll direction reverses", () => {
  const state = { targetIndex: 2, remainder: 40 };
  assert.deepEqual(advanceReorderTarget(state, 4, -24), { targetIndex: 2, remainder: -24 });
  assert.deepEqual(advanceReorderTarget(state, 4, -64), { targetIndex: 1, remainder: 0 });
});

test("advanceReorderTarget clamps large scroll deltas at the first and last positions", () => {
  assert.deepEqual(advanceReorderTarget({ targetIndex: 0, remainder: 0 }, 4, 1000), {
    targetIndex: 3,
    remainder: 0,
  });
  assert.deepEqual(advanceReorderTarget({ targetIndex: 3, remainder: 0 }, 4, -1000), {
    targetIndex: 0,
    remainder: 0,
  });
});

test("scroll boundaries make the first and last positions reachable", () => {
  assert.equal(reorderScrollBoundary(500, 500, 10), "end");
  assert.equal(reorderScrollBoundary(0, 500, -10), "start");
  assert.equal(reorderScrollBoundary(200, 500, 10), null);
  assert.deepEqual(advanceReorderTarget({ targetIndex: 1, remainder: 0 }, 4, 1, "end"), {
    targetIndex: 3,
    remainder: 0,
  });
  assert.deepEqual(advanceReorderTarget({ targetIndex: 2, remainder: 0 }, 4, -1, "start"), {
    targetIndex: 0,
    remainder: 0,
  });
});
