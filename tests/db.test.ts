import assert from "node:assert/strict";

import test from "node:test";

import { declareStore, diffSchemas, openDB, parseStores, schemaBuilder } from "../src/data/db";

import { schema } from "../src/data/schema";

import type { Board, MediaRecord } from "../src/data/models";

test("parseStores parses keyPath, indexes, unique, multiEntry and auto-increment", () => {
  const stores = parseStores({ boards: "id, title, &slug, *tags", media: "++id" });

  assert.deepEqual(stores.boards, {
    keyPath: "id",
    autoIncrement: false,
    indexes: [
      { name: "title" },
      { name: "slug", unique: true },
      { name: "tags", multiEntry: true },
    ],
  });
  assert.deepEqual(stores.media, { keyPath: "id", autoIncrement: true, indexes: [] });
});

test("diffSchemas emits create ops for a new table and a new index", () => {
  const ops = diffSchemas(
    { boards: "id", media: "id" },
    { boards: "id, title", media: "id", tags: "id" },
  );

  assert.deepEqual(ops, [
    { op: "createIndex", store: "boards", name: "title" },
    { op: "createStore", name: "tags", keyPath: "id", autoIncrement: false, indexes: [] },
  ]);
});

test("diffSchemas emits deleteStore for a removed table", () => {
  const ops = diffSchemas({ boards: "id", cards: "id" }, { boards: "id" });

  assert.deepEqual(ops, [{ op: "deleteStore", name: "cards" }]);
});

test("diffSchemas emits deleteIndex for a removed index", () => {
  const ops = diffSchemas({ boards: "id, title, slug" }, { boards: "id, title" });

  assert.deepEqual(ops, [{ op: "deleteIndex", store: "boards", name: "slug" }]);
});

test("diffSchemas recreates the store when the keyPath changes", () => {
  const ops = diffSchemas({ boards: "id" }, { boards: "uuid" });

  assert.deepEqual(ops, [
    { op: "recreateStore", name: "boards", keyPath: "uuid", autoIncrement: false, indexes: [] },
  ]);
});

test("diffSchemas recreates the index when uniqueness changes", () => {
  const ops = diffSchemas({ boards: "id, slug" }, { boards: "id, &slug" });

  assert.deepEqual(ops, [{ op: "recreateIndex", store: "boards", name: "slug", unique: true }]);
});

test("diffSchemas returns no ops for identical schemas", () => {
  assert.deepEqual(diffSchemas({ boards: "id, title" }, { boards: "id, title" }), []);
});

test("openDB rejects non-consecutive versions before touching IndexedDB", async () => {
  await assert.rejects(openDB("muninn-test", [{ version: 2, stores: { boards: "id" } }]));
});

test("openDB rejects an empty version list", async () => {
  await assert.rejects(openDB("muninn-test", []));
});

test("declareStore builds a declaration string from column literals", () => {
  assert.equal(declareStore("id", "title", "createdAt"), "id, title, createdAt");
  assert.equal(declareStore("id", "~blocks", "&slug"), "id, ~blocks, &slug");
});

test("schema versions are consecutive and declare one store per table", () => {
  assert.deepEqual(
    schema.versions.map((entry) => entry.version),
    [1, 2, 3, 4],
  );
  for (const entry of schema.versions) {
    assert.deepEqual(Object.keys(entry.stores).sort(), ["boards", "media"]);
  }
});

test("the favorite migration declares the column and backfills existing boards", () => {
  const favorite = schema.versions[2];

  assert.match(favorite.stores.boards, /(^|, )~favorite(,|$)/);
  assert.equal(typeof favorite.upgrade, "function");
});

test("the tags migration declares the column and backfills existing boards", () => {
  const latest = schema.versions[schema.versions.length - 1];

  assert.match(latest.stores.boards, /(^|, )~tags(,|$)/);
  assert.equal(typeof latest.upgrade, "function");
});

test("schema builder accumulates append-only versions", () => {
  type TestTables = { boards: Board; media: MediaRecord };
  const built = schemaBuilder<TestTables>("test-db")
    .migrate({ stores: { boards: declareStore("id"), media: declareStore("id") } })
    .migrate({
      stores: {
        boards: declareStore(
          "id",
          "title",
          "~favorite",
          "~tags",
          "~blocks",
          "createdAt",
          "updatedAt",
        ),
        media: declareStore("id", "name", "type", "createdAt", "~blob"),
      },
    })
    .build();

  assert.equal(built.name, "test-db");
  assert.deepEqual(
    built.versions.map((entry) => entry.version),
    [1, 2],
  );
  assert.deepEqual(built.versions[1].stores, {
    boards: "id, title, ~favorite, ~tags, ~blocks, createdAt, updatedAt",
    media: "id, name, type, createdAt, ~blob",
  });
});

test("schema builder rejects a final schema that does not match the target", () => {
  type TestTables = { boards: Board; media: MediaRecord };
  schemaBuilder<TestTables>("test-db")
    .migrate({
      stores: { boards: declareStore("id", "title", "~blocks", "createdAt", "updatedAt") },
    })
    // @ts-expect-error the media table is missing from the final schema
    .build();
});

test("schema builder rejects a column that is not a property of the target row", () => {
  type TestTables = { boards: Board; media: MediaRecord };
  schemaBuilder<TestTables>("test-db")
    .migrate({
      stores: {
        boards: declareStore("id", "titel", "~blocks", "createdAt", "updatedAt"),
        media: declareStore("id", "name", "type", "createdAt", "~blob"),
      },
    })
    // @ts-expect-error "titel" is not a property of Board
    .build();
});
