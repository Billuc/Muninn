import { openMuninnDB } from "./schema";

import type { Block, Board, MediaRecord } from "./models";

export function createId(): string {
  return crypto.randomUUID();
}

async function boardsTable() {
  const db = await openMuninnDB();
  return db.table<Board>("boards");
}

async function mediaTable() {
  const db = await openMuninnDB();
  return db.table<MediaRecord>("media");
}

export async function getBoards(): Promise<Board[]> {
  return (await boardsTable()).getAll();
}

export async function getBoard(id: string): Promise<Board | undefined> {
  return (await boardsTable()).get(id);
}

export async function saveBoard(board: Board): Promise<void> {
  await (await boardsTable()).put({ ...board, updatedAt: Date.now() });
}

/**
 * Orders boards for display: favorites first, then everything else, each group
 * by most recently updated. The store returns rows in key order, so this is the
 * only ordering the UI gets.
 */
export function sortBoards(boards: Board[]): Board[] {
  return [...boards].sort((a, b) => {
    const favorite = a.favorite === true;
    const otherFavorite = b.favorite === true;
    if (favorite !== otherFavorite) return favorite ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

/**
 * Sets the favorite flag without going through saveBoard(): that stamps
 * updatedAt, which would reorder the board list on every toggle.
 */
export async function setFavorite(
  boardId: string,
  favorite: boolean,
): Promise<Board | undefined> {
  const board = await getBoard(boardId);
  if (!board) return undefined;
  const updated: Board = { ...board };
  if (favorite) {
    updated.favorite = true;
  } else {
    delete updated.favorite;
  }
  await (await boardsTable()).put(updated);
  return updated;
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
  await (await boardsTable()).delete(id);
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
  await (await mediaTable()).put(media);
}

export async function getMedia(id: string): Promise<MediaRecord | undefined> {
  return (await mediaTable()).get(id);
}

export async function deleteMedia(id: string): Promise<void> {
  await (await mediaTable()).delete(id);
}
