import assert from "node:assert/strict";
import test from "node:test";

import { createBoardRepository } from "../src/data/boardRepository";
import type { BoardChange } from "../src/data/boardRepository";
import { FakeDatabase, flushTasks, makeBoard, makeMedia } from "./helpers/fakeDatabase";

test("overlapping patches serialize and emit in commit order", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const events: string[] = [];
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const repository = createBoardRepository({ db });
  repository.subscribe((change) => events.push(`emit:${change.kind}`));

  const first = repository.patch("board", async (board) => {
    events.push("first:start");
    await gate;
    events.push("first:end");
    return { board: { ...board, title: "first" }, result: 1 };
  });
  const second = repository.patch("board", (board) => {
    events.push("second:start");
    return { board: { ...board, title: "second" }, result: 2 };
  });

  await flushTasks();
  assert.deepEqual(events, ["first:start"]);
  release();
  assert.equal((await first)?.result, 1);
  assert.equal((await second)?.result, 2);
  assert.deepEqual(events, [
    "first:start",
    "first:end",
    "emit:content",
    "second:start",
    "emit:content",
  ]);
  assert.equal(db.boards.get("board")?.title, "second");
});

test("schedulePatch coalesces calls and applies the last patch to the latest board", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({ db, now: () => 50 }, { debounceMs: 400 });
  repository.subscribe((change) => changes.push(change));

  repository.schedulePatch("board", "title", (board) => ({ ...board, title: "first" }));
  repository.schedulePatch("board", "title", (board) => ({ ...board, title: "second" }));
  repository.schedulePatch("board", "title", (board) => ({ ...board, title: "last" }));
  db.boards.set("board", { ...makeBoard(), title: "external", favorite: true });
  t.mock.timers.tick(400);
  await repository.flush("board");

  assert.equal(db.boardSaves, 1);
  assert.equal(db.boards.get("board")?.title, "last");
  assert.equal(db.boards.get("board")?.favorite, true);
  assert.equal(db.boards.get("board")?.updatedAt, 50);
  assert.deepEqual(changes, [{ boardId: "board", kind: "content", updatedAt: 50 }]);
});

test("schedulePatch keys and boards have independent timers", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = new FakeDatabase();
  db.boards.set("a", makeBoard("a"));
  db.boards.set("b", makeBoard("b"));
  const repository = createBoardRepository({ db }, { debounceMs: 100 });

  repository.schedulePatch("a", "first", (board) => ({ ...board, title: "first-old" }));
  repository.schedulePatch("a", "second", (board) => ({ ...board, title: "second" }));
  repository.schedulePatch("b", "first", (board) => ({ ...board, title: "other-board" }));
  t.mock.timers.tick(50);
  repository.schedulePatch("a", "first", (board) => ({ ...board, title: "first-new" }));
  t.mock.timers.tick(50);
  await flushTasks();

  assert.equal(db.boardSaves, 2);
  assert.equal(db.boards.get("a")?.title, "second");
  assert.equal(db.boards.get("b")?.title, "other-board");
  await repository.flush("a");
  assert.equal(db.boards.get("a")?.title, "first-new");
  assert.equal(db.boardSaves, 3);
});

test("flush runs pending patches immediately and clears their timers", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const repository = createBoardRepository({ db });
  repository.schedulePatch("board", "title", (board) => ({ ...board, title: "flushed" }), 10_000);

  await repository.flush("board");
  assert.equal(db.boards.get("board")?.title, "flushed");
  assert.equal(db.boardSaves, 1);
  t.mock.timers.tick(10_000);
  await flushTasks();
  assert.equal(db.boardSaves, 1);
});

test("schedulePatch emits nothing when the fresh patch changes nothing", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({ db });
  repository.subscribe((change) => changes.push(change));
  repository.schedulePatch("board", "noop", (board) => board);

  await repository.flush("board");

  assert.equal(db.boardSaves, 0);
  assert.deepEqual(changes, []);
});

test("scheduled failures are reported and flush resolves", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const errors: unknown[] = [];
  const repository = createBoardRepository({
    db,
    reportError: (error) => errors.push(error),
  });
  const error = new Error("patch failed");
  repository.schedulePatch("board", "bad", () => {
    throw error;
  });

  await repository.flush("board");

  assert.deepEqual(errors, [error]);
  assert.equal(db.boardSaves, 0);
});

test("create stamps updatedAt and emits a created event", async () => {
  const db = new FakeDatabase();
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({ db, now: () => 99 });
  repository.subscribe((change) => changes.push(change));

  const saved = await repository.create(makeBoard("new"));

  assert.ok(saved);
  assert.equal(saved.updatedAt, 99);
  assert.equal(db.boards.get("new"), saved);
  assert.deepEqual(changes, [{ boardId: "new", kind: "created", updatedAt: 99 }]);
});

test("update replaces a board through the generic CRUD path", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const repository = createBoardRepository({ db, now: () => 120 });

  const updated = await repository.update({ ...makeBoard(), title: "updated" });

  assert.ok(updated);
  assert.equal(updated.title, "updated");
  assert.equal(updated.updatedAt, 120);
  assert.equal(db.boards.get("board")?.title, "updated");
});

test("delete emits a deleted event once", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({ db });
  repository.subscribe((change) => changes.push(change));

  assert.equal(await repository.delete("board"), true);

  assert.equal(db.boards.has("board"), false);
  assert.deepEqual(changes, [{ boardId: "board", kind: "deleted" }]);
  assert.deepEqual(db.events, ["delete:boards:board"]);
});

test("generic reads return boards and media", async () => {
  const db = new FakeDatabase();
  const board = makeBoard();
  const media = makeMedia();
  db.boards.set(board.id, board);
  db.media.set(media.id, media);
  const repository = createBoardRepository({ db });

  assert.equal(await repository.get(board.id), board);
  assert.deepEqual(await repository.getAll(), [board]);
  assert.equal(await repository.getMedia(media.id), media);
});

test("write failures are reported without emitting", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const errors: unknown[] = [];
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({
    db,
    reportError: (error) => errors.push(error),
  });
  repository.subscribe((change) => changes.push(change));
  const error = new Error("write failed");
  const media = makeMedia();

  db.saveError = error;
  assert.equal(
    await repository.patch("board", (board) => ({
      board: { ...board, title: "changed" },
      result: undefined,
    })),
    undefined,
  );
  db.saveError = error;
  assert.equal(await repository.create(makeBoard("new")), undefined);
  db.deleteError = error;
  assert.equal(await repository.delete("board"), false);
  db.saveError = error;
  assert.equal(await repository.saveMedia(media), false);
  db.deleteError = error;
  assert.equal(await repository.deleteMedia(media.id), false);

  assert.deepEqual(errors, [error, error, error, error, error]);
  assert.deepEqual(changes, []);
  assert.equal(db.boards.get("board")?.title, "board");
  assert.equal(db.boards.has("new"), false);
});

test("subscribe filters events by board id", async () => {
  const db = new FakeDatabase();
  db.boards.set("a", makeBoard("a"));
  db.boards.set("b", makeBoard("b"));
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({ db, now: () => 1 });
  repository.subscribe((change) => changes.push(change), { boardId: "a" });

  await repository.patchBoard("a", (board) => ({ ...board, title: "a2" }));
  await repository.patchBoard("b", (board) => ({ ...board, title: "b2" }));

  assert.deepEqual(changes, [{ boardId: "a", kind: "content", updatedAt: 1 }]);
});

test("subscribe filters events by kind", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({ db, now: () => 1 });
  repository.subscribe((change) => changes.push(change), { kinds: ["structure", "meta"] });

  await repository.patchBoard("board", (board) => ({ ...board, title: "content" }));
  await repository.patchBoard("board", (board) => ({ ...board, title: "structure" }), {
    kind: "structure",
  });
  await repository.patchBoard("board", (board) => ({ ...board, title: "meta" }), { kind: "meta" });

  assert.deepEqual(changes, [
    { boardId: "board", kind: "structure", updatedAt: 1 },
    { boardId: "board", kind: "meta", updatedAt: 1 },
  ]);
});

test("unsubscribe stops event delivery", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({ db, now: () => 1 });
  const unsubscribe = repository.subscribe((change) => changes.push(change));

  await repository.patchBoard("board", (board) => ({ ...board, title: "first" }));
  unsubscribe();
  await repository.patchBoard("board", (board) => ({ ...board, title: "second" }));

  assert.deepEqual(changes, [{ boardId: "board", kind: "content", updatedAt: 1 }]);
  assert.equal(db.boards.get("board")?.title, "second");
});

test("listener errors are reported and do not break writes or other listeners", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const errors: unknown[] = [];
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({
    db,
    now: () => 1,
    reportError: (error) => errors.push(error),
  });
  const failure = new Error("listener failed");
  repository.subscribe(() => {
    throw failure;
  });
  repository.subscribe((change) => changes.push(change));

  const updated = await repository.patchBoard("board", (board) => ({ ...board, title: "saved" }));

  assert.ok(updated);
  assert.equal(db.boards.get("board")?.title, "saved");
  assert.deepEqual(errors, [failure]);
  assert.deepEqual(changes, [{ boardId: "board", kind: "content", updatedAt: 1 }]);
});

test("events carry updatedAt and declared block metadata", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const changes: BoardChange[] = [];
  const repository = createBoardRepository({ db, now: () => 42 });
  repository.subscribe((change) => changes.push(change));

  await repository.patchBoard("board", (board) => ({ ...board, title: "x" }), {
    kind: "structure",
    blockId: "b1",
    blockType: "note",
  });
  await repository.create(makeBoard("new"));
  await repository.delete("board");

  assert.deepEqual(changes, [
    { boardId: "board", kind: "structure", blockId: "b1", blockType: "note", updatedAt: 42 },
    { boardId: "new", kind: "created", updatedAt: 42 },
    { boardId: "board", kind: "deleted" },
  ]);
});
