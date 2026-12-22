import assert from "node:assert/strict";
import test from "node:test";

import { createBoardRepository } from "../src/data/boardRepository";
import type { Database, TableName, Tables } from "../src/data/database";
import type { Block, Board, MediaRecord } from "../src/data/models";

class FakeDatabase implements Database {
  readonly boards = new Map<string, Board>();
  readonly media = new Map<string, MediaRecord>();
  readonly events: string[] = [];
  boardSaves = 0;
  saveError: Error | null = null;
  deleteError: Error | null = null;

  private table<K extends TableName>(store: K): Map<string, Tables[K]> {
    return (store === "boards" ? this.boards : this.media) as Map<string, Tables[K]>;
  }

  async get<K extends TableName>(store: K, key: string): Promise<Tables[K] | undefined> {
    return this.table(store).get(key);
  }

  async getAll<K extends TableName>(store: K): Promise<Tables[K][]> {
    return Array.from(this.table(store).values());
  }

  async save<K extends TableName>(store: K, value: Tables[K]): Promise<void> {
    if (this.saveError) {
      const error = this.saveError;
      this.saveError = null;
      throw error;
    }
    if (store === "boards") {
      this.boardSaves += 1;
      this.events.push(`save:boards:${value.id}`);
    }
    this.table(store).set(value.id, value);
  }

  async delete<K extends TableName>(store: K, key: string): Promise<void> {
    if (this.deleteError) {
      const error = this.deleteError;
      this.deleteError = null;
      throw error;
    }
    this.events.push(`delete:${store}:${key}`);
    this.table(store).delete(key);
  }
}

function makeBoard(id = "board", blocks: Block[] = []): Board {
  return { id, title: id, blocks, createdAt: 1, updatedAt: 1, favorite: false };
}

function blockIds(board: Board | undefined): string[] {
  return board?.blocks.map((block) => block.id) ?? [];
}

async function flushTasks(): Promise<void> {
  await new Promise((resolve) => setImmediate(resolve));
}

test("overlapping mutations serialize and publish in commit order", async () => {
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

  const first = repository.mutate("board", async (board) => {
    events.push("first:start");
    await gate;
    events.push("first:end");
    return { board: { ...board, title: "first" }, result: 1 };
  });
  const second = repository.mutate("board", (board) => {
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

test("two rapid reorders both persist in invocation order", async () => {
  const db = new FakeDatabase();
  const blocks: Block[] = ["a", "b", "c", "d"].map((id) => ({ id, type: "note", text: id }));
  db.boards.set("board", makeBoard("board", blocks));
  const published: Board[] = [];
  const repository = createBoardRepository({ db, publish: (board) => published.push(board!) });

  await Promise.all([
    repository.reorderBlock("board", "a", 2),
    repository.reorderBlock("board", "d", 0),
  ]);

  assert.deepEqual(blockIds(db.boards.get("board")), ["d", "b", "c", "a"]);
  assert.deepEqual(published.map(blockIds), [
    ["b", "c", "a", "d"],
    ["d", "b", "c", "a"],
  ]);
});

test("schedule coalesces calls and applies the last patch to the latest board", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const published: Board[] = [];
  const repository = createBoardRepository(
    { db, publish: (board) => published.push(board!), now: () => 50 },
    { debounceMs: 400 },
  );

  repository.schedule("board", "title", (board) => ({ ...board, title: "first" }));
  repository.schedule("board", "title", (board) => ({ ...board, title: "second" }));
  repository.schedule("board", "title", (board) => ({ ...board, title: "last" }));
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

test("schedule keys and boards have independent timers", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = new FakeDatabase();
  db.boards.set("a", makeBoard("a"));
  db.boards.set("b", makeBoard("b"));
  const repository = createBoardRepository({ db, publish: () => {} }, { debounceMs: 100 });

  repository.schedule("a", "first", (board) => ({ ...board, title: "first-old" }));
  repository.schedule("a", "second", (board) => ({ ...board, title: "second" }));
  repository.schedule("b", "first", (board) => ({ ...board, title: "other-board" }));
  t.mock.timers.tick(50);
  repository.schedule("a", "first", (board) => ({ ...board, title: "first-new" }));
  t.mock.timers.tick(50);
  await flushTasks();

  assert.equal(db.boardSaves, 2);
  assert.equal(db.boards.get("a")?.title, "second");
  assert.equal(db.boards.get("b")?.title, "other-board");
  await repository.flush("a");
  assert.equal(db.boards.get("a")?.title, "first-new");
  assert.equal(db.boardSaves, 3);
});

test("flush runs pending writes immediately and clears their timers", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const repository = createBoardRepository({ db, publish: () => {} });
  repository.schedule("board", "title", (board) => ({ ...board, title: "flushed" }), 10_000);

  await repository.flush("board");
  assert.equal(db.boards.get("board")?.title, "flushed");
  assert.equal(db.boardSaves, 1);
  t.mock.timers.tick(10_000);
  await flushTasks();
  assert.equal(db.boardSaves, 1);
});

test("patchBlock preserves fields from the freshly read block", async () => {
  const db = new FakeDatabase();
  const todo = {
    id: "todo",
    type: "todo" as const,
    items: [{ id: "old", text: "Old", completed: false }],
    hideCompleted: true,
    futureField: "preserve me",
  };
  db.boards.set("board", makeBoard("board", [todo]));
  const repository = createBoardRepository({ db, publish: () => {} });

  const updated = await repository.patchBlock("board", "todo", (current) =>
    current.type === "todo"
      ? { ...current, items: [{ id: "new", text: "New", completed: true }] }
      : current,
  );

  assert.ok(updated);
  const saved = updated.blocks[0] as typeof todo;
  assert.equal(saved.futureField, "preserve me");
  assert.equal(saved.hideCompleted, true);
  assert.equal(saved.type, "todo");
  assert.deepEqual(saved.items, [{ id: "new", text: "New", completed: true }]);
  assert.equal(await repository.patchBlock("board", "todo", (current) => current), updated);
  assert.equal(await repository.patchBlock("board", "missing", (current) => current), undefined);
  assert.equal(db.boardSaves, 1);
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
  const media: MediaRecord = {
    id: "media",
    blob: new Blob(),
    name: "image.png",
    type: "image/png",
    createdAt: 1,
  };

  db.saveError = error;
  assert.equal(await repository.updateBoardMeta("board", "changed"), undefined);
  db.saveError = error;
  assert.equal(await repository.createBoard(makeBoard("new")), undefined);
  db.deleteError = error;
  assert.equal(await repository.deleteBoard("board"), false);
  db.saveError = error;
  assert.equal(await repository.saveMedia(media), false);
  db.deleteError = error;
  assert.equal(await repository.deleteMedia(media.id), false);

  assert.deepEqual(errors, [error, error, error, error, error]);
  assert.deepEqual(published, []);
  assert.equal(db.boards.get("board")?.title, "board");
  assert.equal(db.boards.has("new"), false);
});

test("schedule skips writes when the fresh patch changes nothing", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const published: (Board | undefined)[] = [];
  const repository = createBoardRepository({ db, publish: (board) => published.push(board) });
  repository.schedule("board", "noop", (board) => board);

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
  repository.schedule("board", "bad", () => {
    throw error;
  });

  await repository.flush("board");

  assert.deepEqual(errors, [error]);
  assert.equal(db.boardSaves, 0);
});

test("createBoard stamps updatedAt and publishes the saved board", async () => {
  const db = new FakeDatabase();
  const published: Board[] = [];
  const repository = createBoardRepository({
    db,
    publish: (board) => published.push(board!),
    now: () => 99,
  });

  const saved = await repository.createBoard(makeBoard("new"));

  assert.ok(saved);
  assert.equal(saved.updatedAt, 99);
  assert.equal(db.boards.get("new"), saved);
  assert.deepEqual(published, [saved]);
});

test("deleteBoard publishes undefined once after deletion", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard());
  const published: (Board | undefined)[] = [];
  const repository = createBoardRepository({ db, publish: (board) => published.push(board) });

  await repository.deleteBoard("board");

  assert.equal(db.boards.has("board"), false);
  assert.deepEqual(published, [undefined]);
  assert.deepEqual(db.events, ["delete:boards:board"]);
});

test("deleteBlock deletes media before saving the board", async () => {
  const db = new FakeDatabase();
  const media: MediaRecord = {
    id: "m1",
    blob: new Blob(),
    name: "one.png",
    type: "image/png",
    createdAt: 1,
  };
  db.media.set(media.id, media);
  db.boards.set(
    "board",
    makeBoard("board", [
      { id: "media-block", type: "media", mediaIds: [media.id] },
      { id: "note", type: "note", text: "keep" },
    ]),
  );
  const repository = createBoardRepository({ db, publish: () => {} });

  await repository.deleteBlock("board", "media-block");

  assert.deepEqual(db.events, ["delete:media:m1", "save:boards:board"]);
  assert.equal(db.media.size, 0);
  assert.deepEqual(blockIds(db.boards.get("board")), ["note"]);
});
