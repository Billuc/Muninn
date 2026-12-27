import assert from "node:assert/strict";
import test from "node:test";

import { createBoardRepository } from "../src/data/boardRepository";
import { createBoardService } from "../src/services/boardService";
import { FakeDatabase, blockIds, makeBoard, makeMedia } from "./helpers/fakeDatabase";
import type { Block, Board } from "../src/data/models";

function setup(db: FakeDatabase, published: (Board | undefined)[] = []) {
  const repository = createBoardRepository({ db, publish: (board) => published.push(board) });
  return { repository, service: createBoardService(() => repository), published };
}

test("two rapid service reorders both persist in invocation order", async () => {
  const db = new FakeDatabase();
  const blocks: Block[] = ["a", "b", "c", "d"].map((id) => ({ id, type: "note", text: id }));
  db.boards.set("board", makeBoard("board", blocks));
  const { service, published } = setup(db);

  await Promise.all([service.reorderBlock("board", "a", 2), service.reorderBlock("board", "d", 0)]);

  assert.deepEqual(blockIds(db.boards.get("board")), ["d", "b", "c", "a"]);
  assert.deepEqual(published.map(blockIds), [
    ["b", "c", "a", "d"],
    ["d", "b", "c", "a"],
  ]);
});

test("service patchBlock preserves fields from the freshly read block", async () => {
  const db = new FakeDatabase();
  const todo = {
    id: "todo",
    type: "todo" as const,
    items: [{ id: "old", text: "Old", completed: false }],
    hideCompleted: true,
    futureField: "preserve me",
  };
  db.boards.set("board", makeBoard("board", [todo]));
  const { service } = setup(db);

  const updated = await service.patchBlock("board", "todo", (current) =>
    current.type === "todo"
      ? { ...current, items: [{ id: "new", text: "New", completed: true }] }
      : current,
  );

  assert.ok(updated);
  const saved = updated.blocks[0] as typeof todo;
  assert.equal(saved.futureField, "preserve me");
  assert.equal(saved.hideCompleted, true);
  assert.deepEqual(saved.items, [{ id: "new", text: "New", completed: true }]);
  assert.equal(await service.patchBlock("board", "todo", (current) => current), updated);
  assert.equal(await service.patchBlock("board", "missing", (current) => current), undefined);
  assert.equal(db.boardSaves, 1);
});

test("service implements block and board use cases over generic patches", async () => {
  const db = new FakeDatabase();
  const blocks: Block[] = [
    { id: "a", type: "note", text: "A" },
    { id: "b", type: "note", text: "B" },
  ];
  db.boards.set("board", makeBoard("board", blocks));
  const { service } = setup(db);

  await service.addBlock("board", { id: "c", type: "note", text: "C" });
  await service.updateBlock("board", { id: "b", type: "note", text: "updated" });
  await service.updateBoardMeta("board", "renamed");
  await service.setFavorite("board", true);
  await service.reorderBlock("board", "c", 1);

  const board = db.boards.get("board");
  assert.deepEqual(blockIds(board), ["a", "c", "b"]);
  assert.equal(board?.title, "renamed");
  assert.equal(board?.favorite, true);
  assert.equal(board?.blocks[2].type, "note");
  if (board?.blocks[2].type === "note") assert.equal(board.blocks[2].text, "updated");
});

test("service setTags normalizes and persists the tag list", async () => {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard("board"));
  const { service, published } = setup(db);

  await service.setTags("board", ["  work ", "work", "", "Personal"]);

  assert.deepEqual(db.boards.get("board")?.tags, ["work", "Personal"]);
  assert.deepEqual(published[0]?.tags, ["work", "Personal"]);

  await service.setTags("board", []);

  assert.deepEqual(db.boards.get("board")?.tags, []);
});

test("service deleteBlock deletes media before saving the board", async () => {
  const db = new FakeDatabase();
  const media = makeMedia("m1");
  db.media.set(media.id, media);
  db.boards.set(
    "board",
    makeBoard("board", [
      { id: "media-block", type: "media", mediaIds: [media.id] },
      { id: "note", type: "note", text: "keep" },
    ]),
  );
  const { service } = setup(db);

  await service.deleteBlock("board", "media-block");

  assert.deepEqual(db.events, ["delete:media:m1", "save:boards:board"]);
  assert.equal(db.media.size, 0);
  assert.deepEqual(blockIds(db.boards.get("board")), ["note"]);
});

test("service deleteBoard cascades media before deleting the board", async () => {
  const db = new FakeDatabase();
  const media = makeMedia("m1");
  db.media.set(media.id, media);
  db.boards.set(
    "board",
    makeBoard("board", [{ id: "media-block", type: "media", mediaIds: [media.id] }]),
  );
  const { service, published } = setup(db);

  assert.equal(await service.deleteBoard("board"), true);

  assert.deepEqual(db.events, ["delete:media:m1", "delete:boards:board"]);
  assert.equal(db.media.size, 0);
  assert.equal(db.boards.has("board"), false);
  assert.deepEqual(published, [undefined]);
});

test("service aborts a block delete when media deletion fails", async () => {
  const db = new FakeDatabase();
  const media = makeMedia("m1");
  db.media.set(media.id, media);
  db.boards.set(
    "board",
    makeBoard("board", [{ id: "media-block", type: "media", mediaIds: [media.id] }]),
  );
  const errors: unknown[] = [];
  const repository = createBoardRepository({
    db,
    publish: () => {},
    reportError: (error) => errors.push(error),
  });
  const service = createBoardService(() => repository);
  const error = new Error("media delete failed");
  db.deleteError = error;

  assert.equal(await service.deleteBlock("board", "media-block"), undefined);

  assert.deepEqual(errors, [error]);
  assert.equal(db.boardSaves, 0);
  assert.deepEqual(blockIds(db.boards.get("board")), ["media-block"]);
  assert.equal(db.media.has(media.id), true);
});
