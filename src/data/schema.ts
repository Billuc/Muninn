import { declareStore, openDB, schemaBuilder, type Database } from "./db";

import type { Board, MediaRecord } from "./models";
import type { CalDAVSettings } from "./caldavSettings";

export const DB_NAME = "muninn";

type Tables = {
  boards: Board;
  media: MediaRecord;
  settings: CalDAVSettings;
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
      // Rows at this version predate the current Board shape; preserve
      // their stored fields and only add the new column.
      void tx.table("boards").each((board, cursor) => {
        cursor.update({ ...(board as Record<string, unknown>), favorite: false });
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
      // Rows at this version predate the current Board shape; preserve
      // their stored fields and only add the new column.
      void tx.table("boards").each((board, cursor) => {
        cursor.update({ ...(board as Record<string, unknown>), tags: [] });
      });
    },
  })
  .migrate({
    stores: {
      boards: declareStore("id", "title", "createdAt", "updatedAt", "~favorite", "~blocks"),
      media: declareStore("id", "name", "type", "createdAt", "~blob"),
      settings: declareStore("id", "~serverUrl", "~authMethod", "~username", "~password", "~token"),
    },
  })
  .build();

let dbPromise: Promise<Database> | null = null;

export function openMuninnDB(): Promise<Database> {
  dbPromise ??= openDB(schema.name, schema.versions);
  return dbPromise;
}
