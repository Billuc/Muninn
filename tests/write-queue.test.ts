import assert from "node:assert/strict";
import test from "node:test";

import createWriteQueue from "../src/data/writeQueue";

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

test("write queue serializes writes for the same key", async () => {
  const enqueue = createWriteQueue();
  const events: string[] = [];
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });

  const first = enqueue("board", async () => {
    events.push("first start");
    await gate;
    events.push("first end");
    return "first";
  });
  const second = enqueue("board", async () => {
    events.push("second start");
    return "second";
  });

  await flushMicrotasks();
  assert.deepEqual(events, ["first start"]);
  release();
  assert.equal(await first, "first");
  assert.equal(await second, "second");
  assert.deepEqual(events, ["first start", "first end", "second start"]);
});

test("write queue runs different keys independently", async () => {
  const enqueue = createWriteQueue();
  const events: string[] = [];
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });

  const first = enqueue("board-a", async () => {
    events.push("a start");
    await gate;
    events.push("a end");
  });
  const second = enqueue("board-b", async () => {
    events.push("b start");
  });

  await flushMicrotasks();
  assert.deepEqual(events, ["a start", "b start"]);
  release();
  await Promise.all([first, second]);
});

test("write queue continues after a rejected write", async () => {
  const enqueue = createWriteQueue();
  const error = new Error("write failed");
  const first = enqueue("board", async () => {
    throw error;
  });
  const second = enqueue("board", async () => "saved");

  await assert.rejects(first, error);
  assert.equal(await second, "saved");
});
