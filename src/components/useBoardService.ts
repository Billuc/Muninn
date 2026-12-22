import { useEffect, useMemo } from "preact/hooks";
import { boardRepository } from "../data/boardRepository";
import type { Block, Board, MediaRecord } from "../data/models";

function createBoardService(boardId: string) {
  return {
    addBlock: (block: Block) => boardRepository.addBlock(boardId, block),
    updateBlock: (block: Block) => boardRepository.updateBlock(boardId, block),
    patchBlock: (blockId: string, patch: (block: Block) => Block) =>
      boardRepository.patchBlock(boardId, blockId, patch),
    moveBlock: (blockId: string, direction: -1 | 1) =>
      boardRepository.moveBlock(boardId, blockId, direction),
    reorderBlock: (blockId: string, targetIndex: number) =>
      boardRepository.reorderBlock(boardId, blockId, targetIndex),
    deleteBlock: (blockId: string) => boardRepository.deleteBlock(boardId, blockId),
    updateBoardMeta: (title: string) => boardRepository.updateBoardMeta(boardId, title),
    setFavorite: (favorite: boolean) => boardRepository.setFavorite(boardId, favorite),
    saveMedia: (media: MediaRecord) => boardRepository.saveMedia(media),
    deleteMedia: (mediaId: string) => boardRepository.deleteMedia(mediaId),
    schedule: (key: string, fn: (board: Board) => Board, delay?: number) =>
      boardRepository.schedule(boardId, key, fn, delay),
    flush: () =>
      boardRepository.flush(boardId).catch((error) => boardRepository.reportError(error)),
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
