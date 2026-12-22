import { getBoardRepository } from "../data/boardRepository";
import type { NewBoard, Repository } from "../data/boardRepository";
import type { Block, Board, MediaRecord } from "../data/models";
import { moveItemToIndex } from "../data/reorder";

type MaybePromise<T> = T | Promise<T>;

function orderedBoard(board: Board, blockId: string, targetIndex: number): Board | undefined {
  if (!board.blocks.some((block) => block.id === blockId)) return undefined;
  const blocks = moveItemToIndex(board.blocks, blockId, targetIndex);
  return blocks === board.blocks ? board : { ...board, blocks };
}

function mediaIdsOf(board: Board): string[] {
  return board.blocks.flatMap((block) => (block.type === "media" ? block.mediaIds : []));
}

class BoardServiceImpl {
  constructor(private readonly getRepository: () => Repository) {}

  getBoard(boardId: string): Promise<Board | undefined> {
    return this.getRepository().get(boardId);
  }

  getBoards(): Promise<Board[]> {
    return this.getRepository().getAll();
  }

  getMedia(mediaId: string): Promise<MediaRecord | undefined> {
    return this.getRepository().getMedia(mediaId);
  }

  createBoard(board: NewBoard): Promise<Board | undefined> {
    return this.getRepository().create(board);
  }

  updateBoard(board: Board): Promise<Board | undefined> {
    return this.getRepository().update(board);
  }

  deleteBoard(boardId: string): Promise<boolean> {
    const repository = this.getRepository();
    return repository.delete(boardId, async (board) => {
      const deleted = await Promise.all(
        mediaIdsOf(board).map((mediaId) => repository.deleteMedia(mediaId)),
      );
      return deleted.every(Boolean);
    });
  }

  private async patchBoard(
    boardId: string,
    fn: (board: Board) => MaybePromise<Board | undefined>,
  ): Promise<Board | undefined> {
    const mutation = await this.getRepository().patch(boardId, async (board) => {
      const next = await fn(board);
      return next ? { board: next, result: undefined, save: next !== board } : undefined;
    });
    return mutation?.board;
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

  moveBlock(boardId: string, blockId: string, direction: -1 | 1): Promise<Board | undefined> {
    return this.patchBoard(boardId, (board) => {
      const index = board.blocks.findIndex((block) => block.id === blockId);
      return orderedBoard(board, blockId, index + direction);
    });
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
    this.getRepository().schedulePatch(boardId, key, fn, delay);
  }

  async flush(boardId?: string): Promise<void> {
    const repository = this.getRepository();
    await repository.flush(boardId).catch((error) => repository.reportError(error));
  }
}

export function createBoardService(getRepository: () => Repository) {
  return new BoardServiceImpl(getRepository);
}

export type BoardService = ReturnType<typeof createBoardService>;

export const boardService: BoardService = createBoardService(getBoardRepository);
