import { createStore, del, get, set, values } from "idb-keyval";
import { boardMigrations } from "./boardMigrations";
import { MigrationPipeline, type StorageValue } from "./migrations";
import type { Block, Board, MediaRecord } from "./models";

const boardStore = createStore("muninn-db", "boards");
const mediaStore = createStore("muninn-db", "media");

const mediaMigrations = new MigrationPipeline((value: StorageValue<any>) =>
  value.data,
);

export function createId(): string {
  return crypto.randomUUID();
}

export async function getBoards(): Promise<Board[]> {
  await migrateBoards();
  const stored = await values<StorageValue<Board> | Board>(boardStore);
  return stored.map((value) => boardMigrations.run(value));
}

export async function getBoard(id: string): Promise<Board | undefined> {
  await migrateBoards();
  const value = await get<StorageValue<Board> | Board>(id, boardStore);
  return value ? boardMigrations.run(value) : undefined;
}

export async function saveBoard(board: Board): Promise<void> {
  const value: StorageValue<Board> = {
    version: boardMigrations.version + 1,
    data: { ...board, updatedAt: Date.now() },
  };
  await set(board.id, value, boardStore);
}

export async function deleteBoard(id: string): Promise<void> {
  const board = await getBoard(id);
  if (board) {
    for (const block of board.blocks) {
      if (block.type === "media") {
        await Promise.all(block.mediaIds.map((mediaId) => deleteMedia(mediaId)));
      }
    }
  }
  await del(id, boardStore);
}

export async function updateBlock(
  boardId: string,
  block: Block,
): Promise<Board | undefined> {
  const board = await getBoard(boardId);
  if (!board) return undefined;
  const blocks = board.blocks.map((item) => (item.id === block.id ? block : item));
  const updated = { ...board, blocks };
  await saveBoard(updated);
  return updated;
}

export async function moveBlock(
  boardId: string,
  blockId: string,
  direction: -1 | 1,
): Promise<Board | undefined> {
  const board = await getBoard(boardId);
  if (!board) return undefined;
  const index = board.blocks.findIndex((block) => block.id === blockId);
  const nextIndex = index + direction;
  if (index < 0 || nextIndex < 0 || nextIndex >= board.blocks.length) return board;
  const blocks = [...board.blocks];
  [blocks[index], blocks[nextIndex]] = [blocks[nextIndex], blocks[index]];
  const updated = { ...board, blocks };
  await saveBoard(updated);
  return updated;
}

export async function deleteBlock(
  boardId: string,
  blockId: string,
): Promise<Board | undefined> {
  const board = await getBoard(boardId);
  if (!board) return undefined;
  const block = board.blocks.find((item) => item.id === blockId);
  if (block?.type === "media") {
    await Promise.all(block.mediaIds.map((mediaId) => deleteMedia(mediaId)));
  }
  const updated = { ...board, blocks: board.blocks.filter((item) => item.id !== blockId) };
  await saveBoard(updated);
  return updated;
}

export async function saveMedia(media: MediaRecord): Promise<void> {
  await set(media.id, { version: mediaMigrations.version + 1, data: media }, mediaStore);
}

export async function getMedia(id: string): Promise<MediaRecord | undefined> {
  await migrateMedia();
  const value = await get<StorageValue<MediaRecord> | MediaRecord>(id, mediaStore);
  if (!value) return undefined;
  return "data" in value ? value.data : value;
}

export async function deleteMedia(id: string): Promise<void> {
  await del(id, mediaStore);
}

async function migrateBoards(): Promise<void> {
  const stored = await values<StorageValue<Board> | Board>(boardStore);
  await Promise.all(
    stored.map(async (value) => {
      const migrated = boardMigrations.run(value);
      const id = migrated.id;
      const isCurrent =
        typeof value === "object" &&
        "version" in value &&
        value.version === boardMigrations.version + 1;
      if (!isCurrent) {
        await set(id, {
          version: boardMigrations.version + 1,
          data: migrated,
        } as StorageValue<Board>, boardStore);
      }
    }),
  );
}

async function migrateMedia(): Promise<void> {
  const stored = await values<StorageValue<MediaRecord> | MediaRecord>(mediaStore);
  await Promise.all(
    stored.map(async (value) => {
      const migrated = mediaMigrations.run(value);
      const isCurrent =
        typeof value === "object" &&
        "version" in value &&
        value.version === mediaMigrations.version + 1;
      if (!isCurrent) {
        await set(migrated.id, {
          version: mediaMigrations.version + 1,
          data: migrated,
        } as StorageValue<MediaRecord>, mediaStore);
      }
    }),
  );
}
