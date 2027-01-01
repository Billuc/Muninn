import assert from "node:assert/strict";
import test from "node:test";

import { createBoardRepository } from "../src/data/boardRepository";
import type { EventBlock } from "../src/data/models";
import { createBoardService } from "../src/components/useBoardService";
import type { EventSync } from "../src/services/caldavSyncService";
import { FakeDatabase, flushTasks, makeBoard } from "./helpers/fakeDatabase";

function event(id: string, title = id): EventBlock {
  return {
    id,
    type: "event",
    title,
    startsAt: "2025-01-15T09:30:00.000Z",
    timeZone: "UTC",
    durationMinutes: 60,
    recurrence: null,
  };
}

function setup(sync: EventSync) {
  const db = new FakeDatabase();
  const errors: unknown[] = [];
  db.boards.set("board", makeBoard("board"));
  const repository = createBoardRepository({
    db,
    reportError: (error) => errors.push(error),
  });
  const service = createBoardService(() => repository, "board", sync);
  return { db, errors, service, repository };
}

test("syncs event creates, updates, scheduled edits and deletes after local saves", async () => {
  const pushed: EventBlock[] = [];
  const removed: string[] = [];
  const sync: EventSync = {
    async push(value) {
      pushed.push(value);
    },
    async remove(id) {
      removed.push(id);
    },
  };
  const { db, service } = setup(sync);

  await service.addBlock(event("one", "created"));
  await service.updateBlock(event("one", "updated"));
  service.schedule("title", (board) => ({
    ...board,
    blocks: board.blocks.map((block) =>
      block.id === "one" ? { ...block, title: "scheduled" } : block,
    ),
  }));
  await service.flush();
  await service.updateBoardMeta("renamed");
  await service.deleteBlock("one");

  assert.deepEqual(
    pushed.map((value) => value.title),
    ["created", "updated", "scheduled"],
  );
  assert.deepEqual(removed, ["one"]);
  assert.equal(db.boards.get("board")?.blocks.length, 0);
});

test("keeps local event changes when a background CalDAV push fails", async () => {
  const failure = new Error("offline");
  const sync: EventSync = {
    async push() {
      throw failure;
    },
    async remove() {},
  };
  const { db, errors, service } = setup(sync);

  const saved = await service.addBlock(event("one"));
  await flushTasks();

  assert.ok(saved);
  assert.equal(db.boards.get("board")?.blocks[0].id, "one");
  assert.deepEqual(errors, [failure]);
});

test("deletes all remote events when their board is deleted", async () => {
  const removed: string[] = [];
  const sync: EventSync = {
    async push() {},
    async remove(id) {
      removed.push(id);
    },
  };
  const { db, service } = setup(sync);
  db.boards.set("board", makeBoard("board", [event("one"), event("two")]));

  assert.equal(await service.deleteBoard(), true);
  assert.deepEqual(removed, ["one", "two"]);
});

test("createBoard syncs initial events", async () => {
  const pushed: EventBlock[] = [];
  const sync: EventSync = {
    async push(value) {
      pushed.push(value);
    },
    async remove() {},
  };
  const db = new FakeDatabase();
  const repository = createBoardRepository({ db, reportError: () => {} });
  const service = createBoardService(() => repository, undefined, sync);

  await service.createBoard(makeBoard("new-board", [event("ev1")]));
  assert.deepEqual(
    pushed.map((e) => e.id),
    ["ev1"],
  );
});
