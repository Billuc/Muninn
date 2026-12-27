import { getBoardRepository } from "../data/boardRepository";
import type { NewBoard, Repository } from "../data/boardRepository";
import type { Block, Board, EventBlock, MediaRecord } from "../data/models";
import { moveItemToIndex } from "../data/reorder";
import { caldavSyncService } from "./caldavSyncService";
import type { EventSync } from "./caldavSyncService";

type MaybePromise<T> = T | Promise<T>;
type SyncChange = { type: "push"; event: EventBlock } | { type: "remove"; eventId: string };

function orderedBoard(board: Board, blockId: string, targetIndex: number): Board | undefined {
  if (!board.blocks.some((block) => block.id === blockId)) return undefined;
  const blocks = moveItemToIndex(board.blocks, blockId, targetIndex);
  return blocks === board.blocks ? board : { ...board, blocks };
}

function mediaIdsOf(board: Board): string[] {
  return board.blocks.flatMap((block) => (block.type === "media" ? block.mediaIds : []));
}

function eventsOf(board: Board | undefined): Map<string, EventBlock> {
  const events = new Map<string, EventBlock>();
  for (const block of board?.blocks ?? []) {
    if (block.type === "event") events.set(block.id, block);
  }
  return events;
}

function syncChangesFor(before: Board | undefined, after: Board): SyncChange[] {
  const previous = eventsOf(before);
  const current = eventsOf(after);
  const changes: SyncChange[] = [];
  for (const [eventId, event] of current) {
    if (previous.get(eventId) !== event) changes.push({ type: "push", event });
  }
  for (const eventId of previous.keys()) {
    if (!current.has(eventId)) changes.push({ type: "remove", eventId });
  }
  return changes;
}

class BoardServiceImpl {
  constructor(
    private readonly getRepository: () => Repository,
    private readonly sync: EventSync,
  ) {}

  getBoard(boardId: string): Promise<Board | undefined> {
    return this.getRepository().get(boardId);
  }

  getBoards(): Promise<Board[]> {
    return this.getRepository().getAll();
  }

  getMedia(mediaId: string): Promise<MediaRecord | undefined> {
    return this.getRepository().getMedia(mediaId);
  }

  async createBoard(board: NewBoard): Promise<Board | undefined> {
    const saved = await this.getRepository().create(board);
    if (saved) this.syncChanges(undefined, saved);
    return saved;
  }

  updateBoard(board: Board): Promise<Board | undefined> {
    return this.patchBoard(board.id, () => board);
  }

  async deleteBoard(boardId: string): Promise<boolean> {
    let deletedBoard: Board | undefined;
    const deleted = await this.getRepository().delete(boardId, async (board) => {
      deletedBoard = board;
      const repository = this.getRepository();
      const removed = await Promise.all(
        mediaIdsOf(board).map((mediaId) => repository.deleteMedia(mediaId)),
      );
      return removed.every(Boolean);
    });
    if (deleted && deletedBoard) {
      this.syncChanges(deletedBoard, { ...deletedBoard, blocks: [] });
    }
    return deleted;
  }

  private async patchBoard(
    boardId: string,
    fn: (board: Board) => MaybePromise<Board | undefined>,
  ): Promise<Board | undefined> {
    let previous: Board | undefined;
    const mutation = await this.getRepository().patch(boardId, async (board) => {
      previous = board;
      const next = await fn(board);
      return next ? { board: next, result: undefined, save: next !== board } : undefined;
    });
    const saved = mutation?.board;
    if (saved && previous) this.syncChanges(previous, saved);
    return saved;
  }

  private syncChanges(before: Board | undefined, after: Board): void {
    for (const change of syncChangesFor(before, after)) {
      const pending =
        change.type === "push" ? this.sync.push(change.event) : this.sync.remove(change.eventId);
      void pending.catch((error) => this.getRepository().reportError(error));
    }
  }

  patchBlock(
    boardId: string,
    blockId: string,
    patch: (block: Block) => Block,
  ): Promise<Board | undefined> {
    return this.patchBoard(boardId, (board) => {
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
    return this.patchBoard(boardId, (board) => ({
      ...board,
      blocks: [...board.blocks, block],
    }));
  }

  updateBoardMeta(boardId: string, title: string): Promise<Board | undefined> {
    return this.patchBoard(boardId, (board) => ({ ...board, title }));
  }

  setFavorite(boardId: string, favorite: boolean): Promise<Board | undefined> {
    return this.patchBoard(boardId, (board) => ({ ...board, favorite }));
  }

  reorderBlock(boardId: string, blockId: string, targetIndex: number): Promise<Board | undefined> {
    return this.patchBoard(boardId, (board) => orderedBoard(board, blockId, targetIndex));
  }

  deleteBlock(boardId: string, blockId: string): Promise<Board | undefined> {
    return this.patchBoard(boardId, async (board) => {
      const block = board.blocks.find((item) => item.id === blockId);
      if (!block) return undefined;
      if (block.type === "media") {
        const repository = this.getRepository();
        const deleted = await Promise.all(
          block.mediaIds.map((mediaId) => repository.deleteMedia(mediaId)),
        );
        if (!deleted.every(Boolean)) return undefined;
      }
      return { ...board, blocks: board.blocks.filter((item) => item.id !== blockId) };
    });
  }

  saveMedia(media: MediaRecord): Promise<boolean> {
    return this.getRepository().saveMedia(media);
  }

  deleteMedia(mediaId: string): Promise<boolean> {
    return this.getRepository().deleteMedia(mediaId);
  }

  schedulePatch(boardId: string, key: string, fn: (board: Board) => Board, delay?: number): void {
    this.getRepository().schedulePatch(boardId, key, fn, delay, (before, after) => {
      this.syncChanges(before, after);
    });
  }

  async flush(boardId?: string): Promise<void> {
    const repository = this.getRepository();
    await repository.flush(boardId).catch((error) => repository.reportError(error));
  }
}

export function createBoardService(
  getRepository: () => Repository,
  sync: EventSync = caldavSyncService,
) {
  return new BoardServiceImpl(getRepository, sync);
}

export type BoardService = ReturnType<typeof createBoardService>;

export const boardService: BoardService = createBoardService(getBoardRepository);
