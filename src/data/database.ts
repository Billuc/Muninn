import type { Board, MediaRecord } from "./models";
import type { CalDAVSettings } from "./caldavSettings";
import { openMuninnDB } from "./schema";

export type Tables = { boards: Board; media: MediaRecord; settings: CalDAVSettings };
export type TableName = keyof Tables;

export type Database = {
  get<K extends TableName>(store: K, key: string): Promise<Tables[K] | undefined>;
  getAll<K extends TableName>(store: K): Promise<Tables[K][]>;
  save<K extends TableName>(store: K, value: Tables[K]): Promise<void>;
  delete<K extends TableName>(store: K, key: string): Promise<void>;
};

async function get<K extends TableName>(store: K, key: string): Promise<Tables[K] | undefined> {
  return (await openMuninnDB()).table<Tables[K]>(store).get(key);
}

async function getAll<K extends TableName>(store: K): Promise<Tables[K][]> {
  return (await openMuninnDB()).table<Tables[K]>(store).getAll();
}

async function save<K extends TableName>(store: K, value: Tables[K]): Promise<void> {
  await (await openMuninnDB()).table<Tables[K]>(store).put(value);
}

async function remove<K extends TableName>(store: K, key: string): Promise<void> {
  await (await openMuninnDB()).table<Tables[K]>(store).delete(key);
}

export const database: Database = { get, getAll, save, delete: remove };
