import { useMemo } from "preact/hooks";
import { boardRepository } from "../data/boardRepository";
import type { NewBoard } from "../data/boardRepository";

export default function useBoardRepository() {
  return useMemo(
    () => ({
      createBoard: (board: NewBoard) => boardRepository.createBoard(board),
      deleteBoard: (boardId: string) => boardRepository.deleteBoard(boardId),
      setFavorite: (boardId: string, favorite: boolean) =>
        boardRepository.setFavorite(boardId, favorite),
    }),
    [],
  );
}
