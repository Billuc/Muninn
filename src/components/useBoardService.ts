import { useEffect, useMemo } from "preact/hooks";
import { getBoardRepository } from "../data/boardRepository";
import type { BoardChangeInit, MaybePromise, NewBoard, Repository } from "../data/boardRepository";
import type { Block, Board, MediaRecord } from "../data/models";
import { moveItemToIndex } from "../data/reorder";
import { normalizeTags } from "../data/tags";

/**
 * Board use cases as exposed to components and islands by the useBoardService
 * hook. Everything except createBoard is bound to the board id passed to the
 * hook; createBoard needs no existing board, so it works without one.
 *
 * Reads are not part of this API: islands re-read through src/data/storage
 * when matching change events arrive (see useBoardChanges). Each committed
 * write emits a BoardChange event whose kind and block metadata (blockId,
 * blockType) the use cases below declare; the repository adds the saved
 * board's updatedAt.
 */
export type BoardService = {
  /** Create a new board. Usable even when the hook was called without a board id. */
  createBoard(board: NewBoard): Promise<Board | undefined>;
  /** Append a block to the bound board. Returns the saved board. */
  addBlock(block: Block): Promise<Board | undefined>;
  /** Replace the block with the same id in the bound board. */
  updateBlock(block: Block): Promise<Board | undefined>;
  /**
   * Patch one block of the bound board. The patch receives the freshly read
   * block, so concurrent edits to other fields are preserved. The emitted
   * event carries the block id.
   */
  patchBlock(blockId: string, patch: (block: Block) => Block): Promise<Board | undefined>;
  /** Move a block of the bound board to a new index. */
  reorderBlock(blockId: string, targetIndex: number): Promise<Board | undefined>;
  /**
   * Delete a block of the bound board. Media blocks delete their media records
   * first; the block delete is aborted when any media deletion fails.
   */
  deleteBlock(blockId: string): Promise<Board | undefined>;
  /** Delete the bound board, cascading to the media records of its media blocks. */
  deleteBoard(): Promise<boolean>;
  /** Rename the bound board. */
  updateBoardMeta(title: string): Promise<Board | undefined>;
  /** Set the favorite flag of the bound board. */
  setFavorite(favorite: boolean): Promise<Board | undefined>;
  /** Replace the tag list of the bound board, normalized and deduplicated. */
  setTags(tags: string[]): Promise<Board | undefined>;
  /** Save a media record. Not board-bound. */
  saveMedia(media: MediaRecord): Promise<boolean>;
  /** Delete a media record. Not board-bound. */
  deleteMedia(mediaId: string): Promise<boolean>;
  /**
   * Debounce a patch of the bound board: rapid calls with the same key are
   * coalesced and only the last patch runs, against the freshest saved row.
   * `init` declares what the patch changes (kind, blockId, blockType) for the
   * emitted event payload.
   */
  schedule(key: string, fn: (board: Board) => Board, init?: BoardChangeInit, delay?: number): void;
  /** Run scheduled patches immediately (of the bound board, or of all boards when no board id was passed). */
  flush(): Promise<void>;
};

function orderedBoard(board: Board, blockId: string, targetIndex: number): Board | undefined {
  if (!board.blocks.some((block) => block.id === blockId)) return undefined;
  const blocks = moveItemToIndex(board.blocks, blockId, targetIndex);
  return blocks === board.blocks ? board : { ...board, blocks };
}

function mediaIdsOf(board: Board): string[] {
  return board.blocks.flatMap((block) => (block.type === "media" ? block.mediaIds : []));
}

function patchBlockRow(
  board: Board,
  blockId: string,
  patch: (block: Block) => Block,
): Board | undefined {
  const index = board.blocks.findIndex((block) => block.id === blockId);
  if (index < 0) return undefined;
  const current = board.blocks[index];
  const next = patch(current);
  if (next === current) return board;
  const blocks = [...board.blocks];
  blocks[index] = next;
  return { ...board, blocks };
}

async function deleteMediaRecords(repository: Repository, mediaIds: string[]): Promise<boolean> {
  const deleted = await Promise.all(mediaIds.map((mediaId) => repository.deleteMedia(mediaId)));
  return deleted.every(Boolean);
}

async function flushPatches(repository: Repository, boardId?: string): Promise<void> {
  await repository.flush(boardId).catch((error) => repository.reportError(error));
}

/**
 * Builds the board use-case API bound to `boardId`. The repository is resolved
 * lazily on each call so this is safe to construct during prerendering.
 * Exported for tests; components and islands should use the useBoardService
 * hook below instead.
 */
export function createBoardService(
  getRepository: () => Repository,
  boardId?: string,
): BoardService {
  function requireBoardId(): string {
    if (!boardId) {
      throw new Error("This operation requires a board id: pass one to useBoardService(boardId).");
    }
    return boardId;
  }

  function patchBoard(
    fn: (board: Board) => MaybePromise<Board | undefined>,
    init: BoardChangeInit = {},
  ): Promise<Board | undefined> {
    return getRepository().patchBoard(requireBoardId(), fn, init);
  }

  function patchBlock(
    blockId: string,
    patch: (block: Block) => Block,
    init: BoardChangeInit = {},
  ): Promise<Board | undefined> {
    return patchBoard((board) => patchBlockRow(board, blockId, patch), {
      kind: "content",
      blockId,
      ...init,
    });
  }

  function deleteBlock(blockId: string): Promise<Board | undefined> {
    return patchBoard(
      async (board) => {
        const block = board.blocks.find((item) => item.id === blockId);
        if (!block) return undefined;
        if (block.type === "media") {
          const deleted = await deleteMediaRecords(getRepository(), block.mediaIds);
          if (!deleted) return undefined;
        }
        return { ...board, blocks: board.blocks.filter((item) => item.id !== blockId) };
      },
      { kind: "structure", blockId },
    );
  }

  function deleteBoard(): Promise<boolean> {
    const repository = getRepository();
    return repository.delete(requireBoardId(), (board) =>
      deleteMediaRecords(repository, mediaIdsOf(board)),
    );
  }

  return {
    createBoard: (board) => getRepository().create(board),
    addBlock: (block) =>
      patchBoard((board) => ({ ...board, blocks: [...board.blocks, block] }), {
        kind: "structure",
        blockId: block.id,
        blockType: block.type,
      }),
    updateBlock: (block) => patchBlock(block.id, () => block, { blockType: block.type }),
    patchBlock,
    reorderBlock: (blockId, targetIndex) =>
      patchBoard((board) => orderedBoard(board, blockId, targetIndex), {
        kind: "structure",
        blockId,
      }),
    deleteBlock,
    deleteBoard,
    updateBoardMeta: (title) => patchBoard((board) => ({ ...board, title }), { kind: "meta" }),
    setFavorite: (favorite) => patchBoard((board) => ({ ...board, favorite }), { kind: "meta" }),
    setTags: (tags) =>
      patchBoard((board) => ({ ...board, tags: normalizeTags(tags) }), { kind: "meta" }),
    saveMedia: (media) => getRepository().saveMedia(media),
    deleteMedia: (mediaId) => getRepository().deleteMedia(mediaId),
    schedule: (key, fn, init, delay) =>
      getRepository().schedulePatch(requireBoardId(), key, fn, delay, init),
    flush: () => flushPatches(getRepository(), boardId),
  };
}

/**
 * The single write access point for components and islands.
 *
 * Pass a board id to bind block and board operations to that board; without a
 * board id only createBoard (and flush) are usable. Scheduled (debounced)
 * patches are flushed when the component unmounts so no edit is lost.
 */
export default function useBoardService(boardId?: string): BoardService {
  const service = useMemo(() => createBoardService(getBoardRepository, boardId), [boardId]);
  useEffect(() => {
    return () => {
      void service.flush();
    };
  }, [service]);
  return service;
}
