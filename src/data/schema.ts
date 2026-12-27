import { declareStore, openDB, schemaBuilder, type Database } from "./db";

import type { Board, MediaRecord } from "./models";

export const DB_NAME = "muninn";

type Tables = {
  boards: Board;
  media: MediaRecord;
};

/**
 * Board row as stored by older versions, before the favorite and tags
 * columns existed. Backfills keep values a newer version already wrote.
 */
type LegacyBoard = Omit<Board, "favorite" | "tags"> & {
  favorite?: boolean;
  tags?: string[];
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
  .migrate({
    stores: {
      boards: declareStore("id", "title", "createdAt", "updatedAt", "~favorite", "~blocks"),
      media: declareStore("id", "name", "type", "createdAt", "~blob"),
    },
    upgrade: (tx) => {
      void tx.table<LegacyBoard>("boards").each((board, cursor) => {
        cursor.update({ ...board, favorite: board.favorite ?? false });
      });
    },
  })
  .migrate({
    stores: {
      boards: declareStore(
        "id",
        "title",
        "createdAt",
        "updatedAt",
        "~favorite",
        "~tags",
        "~blocks",
      ),
      media: declareStore("id", "name", "type", "createdAt", "~blob"),
    },
    upgrade: (tx) => {
      void tx.table<LegacyBoard>("boards").each((board, cursor) => {
        cursor.update({ ...board, tags: board.tags ?? [] });
      });
    },
  })
  .build();

let dbPromise: Promise<Database> | null = null;

export function openMuninnDB(): Promise<Database> {
  dbPromise ??= openDB(schema.name, schema.versions);
  return dbPromise;
}
