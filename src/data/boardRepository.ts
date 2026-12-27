import { database } from "./database";
import type { Database } from "./database";
import type { Board, MediaRecord } from "./models";
import { publishBoard, sharedSlot } from "./boardSignals";
import createWriteQueue from "./writeQueue";
import { showToast } from "../components/toast";

type Deps = {
  db: Database;
  publish: (board?: Board) => void;
  now?: () => number;
  reportError?: (error: unknown) => void;
};

type Options = { debounceMs?: number };
export type NewBoard = Omit<Board, "updatedAt"> & { updatedAt?: number };
type MaybePromise<T> = T | Promise<T>;
export type PatchResult<T> = { board: Board; result: T; save?: boolean };
type Pending = {
  boardId: string;
  timer: ReturnType<typeof setTimeout>;
  run: () => Promise<unknown>;
  promise?: Promise<unknown>;
};

function pendingKey(boardId: string, key: string): string {
  return JSON.stringify([boardId, key]);
}

class BoardRepository {
  private readonly writes = createWriteQueue();
  private readonly pending = new Map<string, Pending>();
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

  get(boardId: string): Promise<Board | undefined> {
    return this.deps.db.get("boards", boardId);
  }

  getAll(): Promise<Board[]> {
    return this.deps.db.getAll("boards");
  }

  getMedia(mediaId: string): Promise<MediaRecord | undefined> {
    return this.deps.db.get("media", mediaId);
  }

  async patch<T>(
    boardId: string,
    fn: (board: Board) => MaybePromise<PatchResult<T> | undefined>,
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
        this.deps.publish(saved);
        return { board: saved, result: patch.result };
      } catch (error) {
        this.reportError(error);
        return undefined;
      }
    });
  }

  private async patchBoard(
    boardId: string,
    fn: (board: Board) => MaybePromise<Board | undefined>,
  ): Promise<Board | undefined> {
    const mutation = await this.patch(boardId, async (board) => {
      const next = await fn(board);
      return next ? { board: next, result: undefined, save: next !== board } : undefined;
    });
    return mutation?.board;
  }

  async create(board: NewBoard): Promise<Board | undefined> {
    return this.writes(board.id, async () => {
      try {
        const saved = { ...board, updatedAt: this.now() };
        await this.deps.db.save("boards", saved);
        this.deps.publish(saved);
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
        this.deps.publish(undefined);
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

  schedulePatch(
    boardId: string,
    key: string,
    fn: (board: Board) => Board,
    delay = this.debounceMs,
  ): void {
    const id = pendingKey(boardId, key);
    const previous = this.pending.get(id);
    if (previous) clearTimeout(previous.timer);
    const run = () => this.patchBoard(boardId, fn);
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
      publish: publishBoard,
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

function registerFlushListeners(repository: Repository): void {
  const flush = () => void repository.flush().catch((error) => repository.reportError(error));
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

export function getBoardRepository(): Repository {
  if (typeof window === "undefined") {
    throw new Error("The board repository is only available in the browser.");
  }
  const slot = sharedSlot<Repository | null>("muninn:boardRepository", null);
  if (slot.value) return slot.value;
  const created = createDefaultRepository();
  slot.value = created;
  registerFlushListeners(created);
  return created;
}
