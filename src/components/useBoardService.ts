import { useEffect, useMemo } from "preact/hooks";
import { boardService } from "../services/boardService";
import type { Block, Board, MediaRecord } from "../data/models";

function createBoardService(boardId: string) {
  return {
    addBlock: (block: Block) => boardService.addBlock(boardId, block),
    updateBlock: (block: Block) => boardService.updateBlock(boardId, block),
    patchBlock: (blockId: string, patch: (block: Block) => Block) =>
      boardService.patchBlock(boardId, blockId, patch),
    reorderBlock: (blockId: string, targetIndex: number) =>
      boardService.reorderBlock(boardId, blockId, targetIndex),
    deleteBlock: (blockId: string) => boardService.deleteBlock(boardId, blockId),
    updateBoardMeta: (title: string) => boardService.updateBoardMeta(boardId, title),
    setFavorite: (favorite: boolean) => boardService.setFavorite(boardId, favorite),
    setTags: (tags: string[]) => boardService.setTags(boardId, tags),
    saveMedia: (media: MediaRecord) => boardService.saveMedia(media),
    deleteMedia: (mediaId: string) => boardService.deleteMedia(mediaId),
    schedule: (key: string, fn: (board: Board) => Board, delay?: number) =>
      boardService.schedulePatch(boardId, key, fn, delay),
    flush: () => boardService.flush(boardId),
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
