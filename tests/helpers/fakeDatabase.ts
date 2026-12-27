import type { Database, TableName, Tables } from "../../src/data/database";
import type { Block, Board, MediaRecord } from "../../src/data/models";
import type { CalDAVSettings } from "../../src/data/caldavSettings";

export class FakeDatabase implements Database {
  readonly boards = new Map<string, Board>();
  readonly media = new Map<string, MediaRecord>();
  readonly settings = new Map<string, CalDAVSettings>();
  readonly events: string[] = [];
  boardSaves = 0;
  saveError: Error | null = null;
  deleteError: Error | null = null;

  private table<K extends TableName>(store: K): Map<string, Tables[K]> {
    const tables = { boards: this.boards, media: this.media, settings: this.settings };
    return tables[store] as Map<string, Tables[K]>;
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

export function makeBoard(id = "board", blocks: Block[] = [], tags: string[] = []): Board {
  return { id, title: id, blocks, createdAt: 1, updatedAt: 1, favorite: false, tags };
}

export function makeMedia(id = "media"): MediaRecord {
  return {
    id,
    blob: new Blob(),
    name: `${id}.png`,
    type: "image/png",
    createdAt: 1,
  };
}

export function blockIds(board: Board | undefined): string[] {
  return board?.blocks.map((block) => block.id) ?? [];
}

export async function flushTasks(): Promise<void> {
  await new Promise((resolve) => setImmediate(resolve));
}
