import { useEffect, useMemo } from "preact/hooks";
import { getBoardRepository } from "../data/boardRepository";
import type { Block, Board, MediaRecord } from "../data/models";

function createBoardService(boardId: string) {
  return {
    addBlock: (block: Block) => getBoardRepository().addBlock(boardId, block),
    updateBlock: (block: Block) => getBoardRepository().updateBlock(boardId, block),
    patchBlock: (blockId: string, patch: (block: Block) => Block) =>
      getBoardRepository().patchBlock(boardId, blockId, patch),
    moveBlock: (blockId: string, direction: -1 | 1) =>
      getBoardRepository().moveBlock(boardId, blockId, direction),
    reorderBlock: (blockId: string, targetIndex: number) =>
      getBoardRepository().reorderBlock(boardId, blockId, targetIndex),
    deleteBlock: (blockId: string) => getBoardRepository().deleteBlock(boardId, blockId),
    updateBoardMeta: (title: string) => getBoardRepository().updateBoardMeta(boardId, title),
    setFavorite: (favorite: boolean) => getBoardRepository().setFavorite(boardId, favorite),
    saveMedia: (media: MediaRecord) => getBoardRepository().saveMedia(media),
    deleteMedia: (mediaId: string) => getBoardRepository().deleteMedia(mediaId),
    schedule: (key: string, fn: (board: Board) => Board, delay?: number) =>
      getBoardRepository().schedule(boardId, key, fn, delay),
    flush: () =>
      getBoardRepository()
        .flush(boardId)
        .catch((error) => getBoardRepository().reportError(error)),
  };
}

export default function useBoardService(boardId: string) {
  const service = useMemo(() => createBoardService(boardId), [boardId]);
  useEffect(() => {
    return () => {
      void service.flush();
    };
  }, [service]);
  return service;
}
