import assert from "node:assert/strict";
import test from "node:test";
import { boardMigrations } from "../src/data/boardMigrations";
import { MigrationPipeline, type StorageValue } from "../src/data/migrations";

test("board migrations normalize legacy raw records", () => {
  const legacy = {
    id: "board-1",
    title: "Legacy",
    cards: [{ id: "note-1", type: "note", text: "Hello" }],
  };

  const migrated = boardMigrations.run(legacy);

  assert.equal(migrated.id, "board-1");
  assert.equal(migrated.title, "Legacy");
  assert.deepEqual(migrated.blocks, legacy.cards);
  assert.equal(typeof migrated.createdAt, "number");
  assert.equal(typeof migrated.updatedAt, "number");
});

test("board migrations upgrade versioned records", () => {
  const legacy = {
    id: "board-1",
    title: "Legacy",
    cards: [{ id: "todo-1", type: "todo", items: [] }],
  };
  const value: StorageValue<typeof legacy> = { version: 0, data: legacy };

  const migrated = boardMigrations.run(value);

  assert.equal(migrated.blocks[0].type, "todo");
});

test("migration pipelines preserve data for later versions", () => {
  const pipeline = new MigrationPipeline((value) => value.data).next((value) => ({
    ...value.data,
    migrated: true,
  }));

  const migrated = pipeline.run({ version: 8, data: { name: "current" } });

  assert.deepEqual(migrated, { name: "current" });
});
