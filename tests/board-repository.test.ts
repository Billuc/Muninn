import assert from "node:assert/strict";
import test from "node:test";

import { createBoardRepository } from "../src/data/boardRepository";
import { FakeDatabase, flushTasks, makeBoard, makeMedia } from "./helpers/fakeDatabase";
import type { Board } from "../src/data/models";

test("overlapping patches serialize and publish in commit order", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const events: string[] = [];
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const repository = createBoardRepository({
    db,
    publish: (board) => events.push(`publish:${board?.title}`),
  });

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
    "publish:first",
    "second:start",
    "publish:second",
  ]);
  assert.equal(db.boards.get("board")?.title, "second");
});

test("schedulePatch coalesces calls and applies the last patch to the latest board", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const published: Board[] = [];
  const repository = createBoardRepository(
    { db, publish: (board) => published.push(board!), now: () => 50 },
    { debounceMs: 400 },
  );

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
  assert.equal(published.length, 1);
  assert.equal(published[0].title, "last");
});

test("schedulePatch keys and boards have independent timers", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = new FakeDatabase();
  db.boards.set("a", makeBoard("a"));
  db.boards.set("b", makeBoard("b"));
  const repository = createBoardRepository({ db, publish: () => {} }, { debounceMs: 100 });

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
  const repository = createBoardRepository({ db, publish: () => {} });
  repository.schedulePatch("board", "title", (board) => ({ ...board, title: "flushed" }), 10_000);

  await repository.flush("board");
  assert.equal(db.boards.get("board")?.title, "flushed");
  assert.equal(db.boardSaves, 1);
  t.mock.timers.tick(10_000);
  await flushTasks();
  assert.equal(db.boardSaves, 1);
});

test("schedulePatch skips writes when the fresh patch changes nothing", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const published: (Board | undefined)[] = [];
  const repository = createBoardRepository({ db, publish: (board) => published.push(board) });
  repository.schedulePatch("board", "noop", (board) => board);

  await repository.flush("board");

  assert.equal(db.boardSaves, 0);
  assert.deepEqual(published, []);
});

test("scheduled failures are reported and flush resolves", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const errors: unknown[] = [];
  const repository = createBoardRepository({
    db,
    publish: () => {},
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

test("create stamps updatedAt and publishes the saved board", async () => {
  const db = new FakeDatabase();
  const published: Board[] = [];
  const repository = createBoardRepository({
    db,
    publish: (board) => published.push(board!),
    now: () => 99,
  });

  const saved = await repository.create(makeBoard("new"));

  assert.ok(saved);
  assert.equal(saved.updatedAt, 99);
  assert.equal(db.boards.get("new"), saved);
  assert.deepEqual(published, [saved]);
});

test("update replaces a board through the generic CRUD path", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const repository = createBoardRepository({ db, publish: () => {}, now: () => 120 });

  const updated = await repository.update({ ...makeBoard(), title: "updated" });

  assert.ok(updated);
  assert.equal(updated.title, "updated");
  assert.equal(updated.updatedAt, 120);
  assert.equal(db.boards.get("board")?.title, "updated");
});

test("delete publishes undefined once after deletion", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const published: (Board | undefined)[] = [];
  const repository = createBoardRepository({ db, publish: (board) => published.push(board) });

  assert.equal(await repository.delete("board"), true);

  assert.equal(db.boards.has("board"), false);
  assert.deepEqual(published, [undefined]);
  assert.deepEqual(db.events, ["delete:boards:board"]);
});

test("generic reads return boards and media", async () => {
  const db = new FakeDatabase();
  const board = makeBoard();
  const media = makeMedia();
  db.boards.set(board.id, board);
  db.media.set(media.id, media);
  const repository = createBoardRepository({ db, publish: () => {} });

  assert.equal(await repository.get(board.id), board);
  assert.deepEqual(await repository.getAll(), [board]);
  assert.equal(await repository.getMedia(media.id), media);
});

test("write failures are reported without publishing", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const errors: unknown[] = [];
  const published: (Board | undefined)[] = [];
  const repository = createBoardRepository({
    db,
    publish: (board) => published.push(board),
    reportError: (error) => errors.push(error),
  });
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
  assert.deepEqual(published, []);
  assert.equal(db.boards.get("board")?.title, "board");
  assert.equal(db.boards.has("new"), false);
});
