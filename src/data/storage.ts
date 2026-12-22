import { openMuninnDB } from "./schema";
import { expandEvent } from "./recurrence";
import { moveItemToIndex } from "./reorder";
import createWriteQueue from "./writeQueue";

import type { Block, Board, MediaRecord } from "./models";
import type { Occurrence } from "./recurrence";

const blockWrites = createWriteQueue();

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
    if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

/**
 * Sets the favorite flag. Going through saveBoard() stamps updatedAt, so
 * starring a board also counts as activity for the recency ordering.
 */
export async function setFavorite(boardId: string, favorite: boolean): Promise<Board | undefined> {
  const board = await getBoard(boardId);
  if (!board) return undefined;
  const updated = { ...board, favorite };
  await saveBoard(updated);
  return updated;
}

/**
 * Confirmation prompt for deleting a board. Mentions the media files that
 * deleteBoard() would remove along with the board, when any exist.
 */
export function boardDeletionMessage(board: Board): string {
  const mediaCount = board.blocks.reduce(
    (sum, block) => (block.type === "media" ? sum + block.mediaIds.length : sum),
    0,
  );
  const media =
    mediaCount === 0
      ? ""
      : mediaCount === 1
        ? " and its media file"
        : ` and its ${mediaCount} media files`;
  return `Delete board "${board.title}"${media}? This cannot be undone.`;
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

export function updateBlock(boardId: string, block: Block): Promise<Board | undefined> {
  return blockWrites(boardId, async () => {
    const board = await getBoard(boardId);
    if (!board) return undefined;
    const blocks = board.blocks.map((item) => (item.id === block.id ? block : item));
    const updated = { ...board, blocks };
    await saveBoard(updated);
    return updated;
  });
}

async function saveBlockOrder(
  board: Board | undefined,
  blockId: string,
  targetIndex: number,
): Promise<Board | undefined> {
  if (!board) return undefined;
  const blocks = moveItemToIndex(board.blocks, blockId, targetIndex);
  if (blocks === board.blocks) return board;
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
  return saveBlockOrder(board, blockId, index + direction);
}

export async function reorderBlock(
  boardId: string,
  blockId: string,
  targetIndex: number,
): Promise<Board | undefined> {
  return saveBlockOrder(await getBoard(boardId), blockId, targetIndex);
}

export async function deleteBlock(boardId: string, blockId: string): Promise<Board | undefined> {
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

/** An occurrence enriched with the board it belongs to, for dashboard widgets. */
export interface UpcomingEvent extends Occurrence {
  boardId: string;
  boardTitle: string;
}

/**
 * The next `limit` event occurrences across the given boards, starting within
 * the next `windowDays` days from `now`, soonest first. Recurrences are
 * expanded on read via `expandEvent`, so a recurring event contributes each of
 * its upcoming occurrences rather than just its first date.
 */
export function collectUpcomingEvents(
  boards: Board[],
  limit: number,
  windowDays: number,
  now: number,
): UpcomingEvent[] {
  const range = { start: now, end: now + windowDays * 86_400_000 };
  const events: UpcomingEvent[] = [];
  for (const board of boards) {
    for (const block of board.blocks) {
      if (block.type !== "event") continue;
      for (const occurrence of expandEvent(block, range)) {
        events.push({ ...occurrence, boardId: board.id, boardTitle: board.title });
      }
    }
  }
  events.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  return events.slice(0, limit);
}

/** The next upcoming events across all stored boards; see `collectUpcomingEvents`. */
export async function getUpcomingEvents(
  limit: number,
  windowDays: number,
  now: number = Date.now(),
): Promise<UpcomingEvent[]> {
  return collectUpcomingEvents(await getBoards(), limit, windowDays, now);
}
