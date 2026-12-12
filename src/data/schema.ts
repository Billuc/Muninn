import { declareStore, openDB, schemaBuilder, type Database } from "./db";

import type { Board, MediaRecord } from "./models";

export const DB_NAME = "muninn";

type Tables = {
  boards: Board;
  media: MediaRecord;
};

export const schema = schemaBuilder<Tables>(DB_NAME)
  .migrate({
    stores: {
      boards: declareStore("id"),
      media: declareStore("id"),
    },
  })
  .migrate({
    stores: {
      boards: declareStore("id", "title", "createdAt", "updatedAt", "~blocks"),
      media: declareStore("id", "name", "type", "createdAt", "~blob"),
    },
  })
  .build();

let dbPromise: Promise<Database> | null = null;

export function openMuninnDB(): Promise<Database> {
  dbPromise ??= openDB(schema.name, schema.versions);
  return dbPromise;
}
