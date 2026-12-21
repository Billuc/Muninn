import assert from "node:assert/strict";

import test from "node:test";

import { blockTargetIndex, moveBlockToIndex } from "../src/data/blockOrder";

const blocks = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

test("moveBlockToIndex moves a block forward without mutating the input", () => {
  const result = moveBlockToIndex(blocks, "b", 3);

  assert.deepEqual(
    result.map((block) => block.id),
    ["a", "c", "d", "b"],
  );
  assert.deepEqual(
    blocks.map((block) => block.id),
    ["a", "b", "c", "d"],
  );
});

test("moveBlockToIndex moves a block backward", () => {
  const result = moveBlockToIndex(blocks, "d", 1);

  assert.deepEqual(
    result.map((block) => block.id),
    ["a", "d", "b", "c"],
  );
});

test("moveBlockToIndex returns the input for a no-op or invalid move", () => {
  assert.equal(moveBlockToIndex(blocks, "b", 1), blocks);
  assert.equal(moveBlockToIndex(blocks, "missing", 1), blocks);
  assert.equal(moveBlockToIndex(blocks, "b", -1), blocks);
  assert.equal(moveBlockToIndex(blocks, "b", blocks.length), blocks);
});

test("blockTargetIndex keeps the initial position before scrolling", () => {
  const slots = [
    { id: "a", top: 0, bottom: 100 },
    { id: "b", top: 120, bottom: 220 },
    { id: "c", top: 240, bottom: 340 },
  ];

  assert.equal(blockTargetIndex(slots, "b", 170, 0), 1);
});

test("blockTargetIndex follows the fixed block center as the page scrolls", () => {
  const slots = [
    { id: "a", top: 0, bottom: 100 },
    { id: "b", top: 120, bottom: 220 },
    { id: "c", top: 240, bottom: 340 },
    { id: "d", top: 360, bottom: 460 },
  ];

  assert.equal(blockTargetIndex(slots, "b", 170, 150), 2);
  assert.equal(blockTargetIndex(slots, "b", 170, 300), 3);
  assert.equal(blockTargetIndex(slots, "b", 170, -150), 0);
});

test("blockTargetIndex accounts for variable block heights", () => {
  const slots = [
    { id: "a", top: 0, bottom: 200 },
    { id: "b", top: 220, bottom: 260 },
    { id: "c", top: 280, bottom: 580 },
  ];

  assert.equal(blockTargetIndex(slots, "b", 240, 0), 1);
  assert.equal(blockTargetIndex(slots, "b", 240, 200), 2);
});
