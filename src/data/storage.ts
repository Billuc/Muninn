/**
 * Read-side data access. Islands re-read through these helpers when matching
 * board change events arrive (see the useBoardChanges hook in
 * src/components/useBoardChanges.ts); writes go through the useBoardService
 * hook (src/components/useBoardService.ts), which emits those events after
 * each commit via the board repository.
 */
import { database } from "./database";
import { expandEvent } from "./recurrence";

import type { Board, MediaRecord } from "./models";
import type { Occurrence } from "./recurrence";

export function createId(): string {
  return crypto.randomUUID();
}

export function getBoards(): Promise<Board[]> {
  return database.getAll("boards");
}

export function getBoard(id: string): Promise<Board | undefined> {
  return database.get("boards", id);
}

export function getMedia(id: string): Promise<MediaRecord | undefined> {
  return database.get("media", id);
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
