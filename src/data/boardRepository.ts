import { database } from "./database";
import type { Database } from "./database";
import type { Block, Board, MediaRecord } from "./models";
import { publishBoard, sharedSlot } from "./boardSignals";
import { moveItemToIndex } from "./reorder";
import createWriteQueue from "./writeQueue";

type Deps = {
  db: Database;
  publish: (board?: Board) => void;
  now?: () => number;
  reportError?: (error: unknown) => void;
};

type Options = { debounceMs?: number };
export type NewBoard = Omit<Board, "updatedAt"> & { updatedAt?: number };
type MaybePromise<T> = T | Promise<T>;
type Mutation<T> = { board: Board; result: T; save?: boolean };
type Pending = {
  boardId: string;
  timer: ReturnType<typeof setTimeout>;
  run: () => Promise<unknown>;
  promise?: Promise<unknown>;
};

function pendingKey(boardId: string, key: string): string {
  return JSON.stringify([boardId, key]);
}

function orderedBoard(board: Board, blockId: string, targetIndex: number): Board | undefined {
  if (!board.blocks.some((block) => block.id === blockId)) return undefined;
  const blocks = moveItemToIndex(board.blocks, blockId, targetIndex);
  return blocks === board.blocks ? board : { ...board, blocks };
}

function mediaIdsOf(board: Board): string[] {
  return board.blocks.flatMap((block) => (block.type === "media" ? block.mediaIds : []));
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

  async mutate<T>(
    boardId: string,
    fn: (board: Board) => MaybePromise<Mutation<T> | undefined>,
  ): Promise<Mutation<T> | undefined> {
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

  private async mutateBoard(
    boardId: string,
    fn: (board: Board) => MaybePromise<Board | undefined>,
  ): Promise<Board | undefined> {
    const mutation = await this.mutate(boardId, async (board) => {
      const next = await fn(board);
      return next ? { board: next, result: undefined, save: next !== board } : undefined;
    });
    return mutation?.board;
  }

  async createBoard(board: NewBoard): Promise<Board | undefined> {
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

  patchBlock(
    boardId: string,
    blockId: string,
    patch: (block: Block) => Block,
  ): Promise<Board | undefined> {
    return this.mutateBoard(boardId, (board) => {
      const index = board.blocks.findIndex((block) => block.id === blockId);
      if (index < 0) return undefined;
      const current = board.blocks[index];
      const next = patch(current);
      if (next === current) return board;
      const blocks = [...board.blocks];
      blocks[index] = next;
      return { ...board, blocks };
    });
  }

  updateBlock(boardId: string, block: Block): Promise<Board | undefined> {
    return this.patchBlock(boardId, block.id, () => block);
  }

  addBlock(boardId: string, block: Block): Promise<Board | undefined> {
    return this.mutateBoard(boardId, (board) => ({
      ...board,
      blocks: [...board.blocks, block],
    }));
  }

  updateBoardMeta(boardId: string, title: string): Promise<Board | undefined> {
    return this.mutateBoard(boardId, (board) => ({ ...board, title }));
  }

  setFavorite(boardId: string, favorite: boolean): Promise<Board | undefined> {
    return this.mutateBoard(boardId, (board) => ({ ...board, favorite }));
  }

  moveBlock(boardId: string, blockId: string, direction: -1 | 1): Promise<Board | undefined> {
    return this.mutateBoard(boardId, (board) => {
      const index = board.blocks.findIndex((block) => block.id === blockId);
      return orderedBoard(board, blockId, index + direction);
    });
  }

  reorderBlock(boardId: string, blockId: string, targetIndex: number): Promise<Board | undefined> {
    return this.mutateBoard(boardId, (board) => orderedBoard(board, blockId, targetIndex));
  }

  deleteBlock(boardId: string, blockId: string): Promise<Board | undefined> {
    return this.mutateBoard(boardId, async (board) => {
      const block = board.blocks.find((item) => item.id === blockId);
      if (!block) return undefined;
      if (block.type === "media") {
        await Promise.all(block.mediaIds.map((id) => this.deps.db.delete("media", id)));
      }
      return { ...board, blocks: board.blocks.filter((item) => item.id !== blockId) };
    });
  }

  async deleteBoard(boardId: string): Promise<boolean> {
    return this.writes(boardId, async () => {
      try {
        const board = await this.deps.db.get("boards", boardId);
        if (board) {
          await Promise.all(mediaIdsOf(board).map((id) => this.deps.db.delete("media", id)));
        }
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

  schedule(
    boardId: string,
    key: string,
    fn: (board: Board) => Board,
    delay = this.debounceMs,
  ): void {
    const id = pendingKey(boardId, key);
    const previous = this.pending.get(id);
    if (previous) clearTimeout(previous.timer);
    const run = () => this.mutate(boardId, (board) => ({ board: fn(board), result: undefined }));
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

function createDefaultRepository(): BoardRepository {
  return createBoardRepository(
    { db: database, publish: publishBoard, now: Date.now },
    { debounceMs: 400 },
  );
}

function registerFlushListeners(repository: BoardRepository): void {
  const flush = () => void repository.flush().catch((error) => repository.reportError(error));
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flush();
  });
}

export function getBoardRepository(): BoardRepository {
  if (typeof window === "undefined") {
    throw new Error("The board repository is only available in the browser.");
  }
  const slot = sharedSlot<BoardRepository | null>("muninn:boardRepository", null);
  if (slot.value) return slot.value;
  const created = createDefaultRepository();
  slot.value = created;
  registerFlushListeners(created);
  return created;
}
