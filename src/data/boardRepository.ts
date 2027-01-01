import { sharedSignal } from "noxt/runtime";
import { database } from "./database";
import type { Database } from "./database";
import type { Block, Board, MediaRecord } from "./models";
import createWriteQueue from "./writeQueue";
import { showToast } from "../components/toast";

type Deps = {
  db: Database;
  now?: () => number;
  reportError?: (error: unknown) => void;
};

type Options = { debounceMs?: number };
export type NewBoard = Omit<Board, "updatedAt"> & { updatedAt?: number };
export type MaybePromise<T> = T | Promise<T>;
export type PatchResult<T> = { board: Board; result: T; save?: boolean };

/** What a committed write changed, so subscribers can ignore irrelevant events. */
export type BoardChangeKind = "content" | "structure" | "meta" | "created" | "deleted";

/** What a use case declares about its write, for the emitted event payload. */
export type BoardChangeInit = {
  kind?: BoardChangeKind;
  blockId?: string;
  blockType?: Block["type"];
};

export type BoardChange = {
  boardId: string;
  kind: BoardChangeKind;
  /** Set when the write concerns a single block, when the use case knows it. */
  blockId?: string;
  blockType?: Block["type"];
  /** Timestamp stamped on the saved board; absent for deletions. */
  updatedAt?: number;
};
export type BoardChangeFilter = { boardId?: string; kinds?: BoardChangeKind[] };
type Listener = { callback: (change: BoardChange) => void; filter: BoardChangeFilter };

type Pending = {
  boardId: string;
  timer: ReturnType<typeof setTimeout>;
  run: () => Promise<unknown>;
  promise?: Promise<unknown>;
};

function pendingKey(boardId: string, key: string): string {
  return JSON.stringify([boardId, key]);
}

function matches(filter: BoardChangeFilter, change: BoardChange): boolean {
  if (filter.boardId !== undefined && filter.boardId !== change.boardId) return false;
  if (filter.kinds !== undefined && !filter.kinds.includes(change.kind)) return false;
  return true;
}

/**
 * Generic board storage: CRUD plus the write-sync machinery shared by all
 * islands. Domain use cases (addBlock, reorderBlock, ...) live in the service
 * hook (src/components/useBoardService.ts), not here.
 *
 * - Writes on the same board are serialized through a per-board write queue
 *   (src/data/writeQueue.ts), so read-modify-write cycles never interleave.
 *   The queue stays per board, not per block: every commit stamps the board's
 *   updatedAt, so cycles and timestamp ordering must remain serialized per
 *   board even when a write only touches one block.
 * - patch()/patchBoard() run a read-modify-write cycle inside that queue:
 *   read the freshest row, apply the mutation, save, then emit.
 * - schedulePatch() debounces rapid edits (e.g. typing) per [board, key]:
 *   calls are coalesced and only the last patch runs, against the freshest
 *   saved row. flush() runs pending patches immediately; it is called when a
 *   component unmounts and when the page is hidden or closed (see
 *   registerFlushListeners) so no debounced edit is lost.
 * - After every committed write, the repository emits a BoardChange event to
 *   subscribed listeners (see subscribe). Islands subscribe through the
 *   useBoardChanges hook (src/components/useBoardChanges.ts) and re-read what
 *   they display via src/data/storage.ts when a matching event arrives.
 *   Listener errors are reported through reportError and never break writes.
 * - Failures are reported through reportError (a toast in the browser)
 *   instead of throwing, so a failed write never breaks an event handler.
 */
class BoardRepository {
  private readonly writes = createWriteQueue();
  private readonly pending = new Map<string, Pending>();
  private readonly listeners = new Set<Listener>();
  private readonly now: () => number;
  private readonly debounceMs: number;
  private readonly reportWriteError: (error: unknown) => void;

  constructor(
    private readonly deps: Deps,
    options: Options = {},
  ) {
    this.now = deps.now ?? Date.now;
    this.debounceMs = options.debounceMs ?? 400;
    this.reportWriteError = deps.reportError ?? ((error) => console.error(error));
  }

  reportError(error: unknown): void {
    this.reportWriteError(error);
  }

  /**
   * Subscribe to committed writes. The listener is called with each BoardChange
   * matching the filter (all events when no filter is given); the returned
   * function unsubscribes. The payload carries the board id, the change kind,
   * the block id/type when the write concerned a single block, and the saved
   * board's updatedAt, so subscribers can update state incrementally instead
   * of re-reading. Listeners run synchronously after the commit, inside the
   * write queue task, so they should only trigger re-reads or state updates,
   * not writes.
   */
  subscribe(callback: (change: BoardChange) => void, filter: BoardChangeFilter = {}): () => void {
    const listener: Listener = { callback, filter };
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(change: BoardChange): void {
    for (const listener of this.listeners) {
      if (!matches(listener.filter, change)) continue;
      try {
        listener.callback(change);
      } catch (error) {
        this.reportError(error);
      }
    }
  }

  /** Builds the event payload from the use case's declaration and the commit. */
  private emitChange(boardId: string, init: BoardChangeInit, updatedAt?: number): void {
    const change: BoardChange = { boardId, kind: init.kind ?? "content" };
    if (init.blockId !== undefined) change.blockId = init.blockId;
    if (init.blockType !== undefined) change.blockType = init.blockType;
    if (updatedAt !== undefined) change.updatedAt = updatedAt;
    this.emit(change);
  }

  get(boardId: string): Promise<Board | undefined> {
    return this.deps.db.get("boards", boardId);
  }

  getAll(): Promise<Board[]> {
    return this.deps.db.getAll("boards");
  }

  getMedia(mediaId: string): Promise<MediaRecord | undefined> {
    return this.deps.db.get("media", mediaId);
  }

  /**
   * Read-modify-write critical section for one board: serialized with other
   * writes on the same board, saving and emitting only when the mutation
   * produced a changed board (unless save is false). `init` declares what the
   * mutation changed (kind, block id/type) for the event payload.
   */
  async patch<T>(
    boardId: string,
    fn: (board: Board) => MaybePromise<PatchResult<T> | undefined>,
    init: BoardChangeInit = {},
  ): Promise<PatchResult<T> | undefined> {
    return this.writes(boardId, async () => {
      try {
        const board = await this.deps.db.get("boards", boardId);
        if (!board) return undefined;
        const patch = await fn(board);
        if (!patch) return undefined;
        if (patch.save === false) return { board: patch.board, result: patch.result };
        const saved = { ...patch.board, updatedAt: this.now() };
        await this.deps.db.save("boards", saved);
        this.emitChange(boardId, init, saved.updatedAt);
        return { board: saved, result: patch.result };
      } catch (error) {
        this.reportError(error);
        return undefined;
      }
    });
  }

  /** Patch variant returning the saved board; skips the save when nothing changed. */
  async patchBoard(
    boardId: string,
    fn: (board: Board) => MaybePromise<Board | undefined>,
    init: BoardChangeInit = {},
  ): Promise<Board | undefined> {
    const mutation = await this.patch(
      boardId,
      async (board) => {
        const next = await fn(board);
        return next ? { board: next, result: undefined, save: next !== board } : undefined;
      },
      init,
    );
    return mutation?.board;
  }

  async create(board: NewBoard): Promise<Board | undefined> {
    return this.writes(board.id, async () => {
      try {
        const saved = { ...board, updatedAt: this.now() };
        await this.deps.db.save("boards", saved);
        this.emitChange(saved.id, { kind: "created" }, saved.updatedAt);
        return saved;
      } catch (error) {
        this.reportError(error);
        return undefined;
      }
    });
  }

  update(board: Board): Promise<Board | undefined> {
    return this.patchBoard(board.id, () => board);
  }

  async delete(
    boardId: string,
    beforeDelete?: (board: Board) => MaybePromise<boolean | void>,
  ): Promise<boolean> {
    return this.writes(boardId, async () => {
      try {
        const board = await this.deps.db.get("boards", boardId);
        if (board && beforeDelete && (await beforeDelete(board)) === false) return false;
        await this.deps.db.delete("boards", boardId);
        this.emitChange(boardId, { kind: "deleted" });
        return true;
      } catch (error) {
        this.reportError(error);
        return false;
      }
    });
  }

  async saveMedia(media: MediaRecord): Promise<boolean> {
    try {
      await this.deps.db.save("media", media);
      return true;
    } catch (error) {
      this.reportError(error);
      return false;
    }
  }

  async deleteMedia(mediaId: string): Promise<boolean> {
    try {
      await this.deps.db.delete("media", mediaId);
      return true;
    } catch (error) {
      this.reportError(error);
      return false;
    }
  }

  /**
   * Debounce a patch of one board under a key: scheduling again with the same
   * key replaces the pending patch, and the surviving patch runs after
   * `delay` ms against the freshest saved row, emitting the declared change
   * on commit.
   */
  schedulePatch(
    boardId: string,
    key: string,
    fn: (board: Board) => Board,
    delay = this.debounceMs,
    init: BoardChangeInit = {},
    onSaved?: (before: Board, after: Board) => void,
  ): void {
    const id = pendingKey(boardId, key);
    const previous = this.pending.get(id);
    if (previous) clearTimeout(previous.timer);
    const run = async () => {
      let before: Board | undefined;
      const saved = await this.patchBoard(
        boardId,
        (board) => {
          before = board;
          return fn(board);
        },
        init,
      );
      if (saved && before) onSaved?.(before, saved);
      return saved;
    };
    const timer = setTimeout(() => {
      const current = this.pending.get(id);
      if (current?.timer === timer) void this.runPending(id, current);
    }, delay);
    this.pending.set(id, { boardId, timer, run });
  }

  private clearPending(id: string, pending: Pending): void {
    if (this.pending.get(id) === pending) this.pending.delete(id);
  }

  private runPending(id: string, pending: Pending): Promise<unknown> {
    clearTimeout(pending.timer);
    pending.promise ??= pending.run();
    void pending.promise.then(
      () => this.clearPending(id, pending),
      () => this.clearPending(id, pending),
    );
    return pending.promise;
  }

  /** Run all pending scheduled patches immediately (of one board, or of all boards). */
  async flush(boardId?: string): Promise<void> {
    const entries = Array.from(this.pending.entries()).filter(
      ([, pending]) => boardId === undefined || pending.boardId === boardId,
    );
    await Promise.all(entries.map(([id, pending]) => this.runPending(id, pending)));
  }
}

export function createBoardRepository(deps: Deps, options: Options = {}) {
  return new BoardRepository(deps, options);
}

export type Repository = ReturnType<typeof createBoardRepository>;

function createDefaultRepository(): Repository {
  return createBoardRepository(
    {
      db: database,
      now: Date.now,
      reportError: (error) => {
        console.error(error);
        const message = error instanceof Error ? error.message : "Something went wrong";
        showToast(message);
      },
    },
    { debounceMs: 400 },
  );
}

/**
 * Flush pending scheduled patches when the page is hidden or closed, so
 * debounced edits (e.g. text being typed) are not lost.
 */
function registerFlushListeners(repository: Repository): void {
  const flush = () => void repository.flush().catch((error) => repository.reportError(error));
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

/**
 * The per-window repository singleton, created lazily on first use in the
 * browser and shared between island bundles through a shared signal so every
 * island serializes writes, schedules patches, and receives change events on
 * the same instance.
 */
export function getBoardRepository(): Repository {
  if (typeof window === "undefined") {
    throw new Error("The board repository is only available in the browser.");
  }
  const slot = sharedSignal<Repository | null>("muninn:boardRepository", null);
  if (slot.value) return slot.value;
  const created = createDefaultRepository();
  slot.value = created;
  registerFlushListeners(created);
  return created;
}
