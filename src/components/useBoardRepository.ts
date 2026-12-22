import { useMemo } from "preact/hooks";
import { getBoardRepository } from "../data/boardRepository";
import type { NewBoard } from "../data/boardRepository";

export default function useBoardRepository() {
  return useMemo(
    () => ({
      createBoard: (board: NewBoard) => getBoardRepository().createBoard(board),
      deleteBoard: (boardId: string) => getBoardRepository().deleteBoard(boardId),
      setFavorite: (boardId: string, favorite: boolean) =>
        getBoardRepository().setFavorite(boardId, favorite),
    }),
    [],
  );
}
