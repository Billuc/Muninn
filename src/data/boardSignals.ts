import { sharedSignal } from "noxt/runtime";

/**
 * Cross-island board data change notification.
 *
 * Every island is a separate browser bundle with its own component state, so
 * islands cannot see each other's updates directly. Instead, after each
 * committed write the board repository calls publishBoard(), which bumps the
 * shared revision signal below. Islands subscribe with boardDataRevision()
 * and re-read the data they display from IndexedDB (through src/data/storage)
 * whenever the revision changes.
 *
 * There is a single revision for all board data: any committed write can
 * change what any island displays (a block edit also changes the board's
 * updatedAt, which board lists sort by), so every publish notifies everyone.
 */
const BOARD_DATA_REVISION_KEY = "muninn:boardsRevision";

/** Subscribe to board data changes: re-read displayed data when .value changes. */
export function boardDataRevision() {
  return sharedSignal(BOARD_DATA_REVISION_KEY, 0);
}

/** Called by the board repository after every committed write (create, patch, delete). */
export function publishBoard(): void {
  boardDataRevision().value += 1;
}

/**
 * A per-window slot for sharing one lazily created object between island
 * bundles: the first bundle to read the slot stores the value, and every
 * other bundle reuses it through the shared signal. Used for the board
 * repository singleton so all islands share one write queue and one patch
 * schedule (see getBoardRepository in src/data/boardRepository.ts).
 */
export function sharedSlot<T>(key: string, initialValue: T) {
  return sharedSignal(key, initialValue);
}
