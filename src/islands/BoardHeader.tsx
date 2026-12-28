import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import useBoardChanges from "../components/useBoardChanges";
import { getBoard } from "../data/storage";
import type { Board } from "../data/models";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

export default function BoardHeader({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [board, setBoard] = useState<Board>();
  const [loadedBoardId, setLoadedBoardId] = useState<string | null>(null);
  const revision = useBoardChanges(resolvedBoardId, ["meta", "deleted"]);

  useEffect(() => {
    if (!resolvedBoardId) {
      setLoadedBoardId("");
      return;
    }
    let active = true;
    getBoard(resolvedBoardId)
      .then((value) => {
        if (!active) return;
        setBoard(value);
        setLoadedBoardId(resolvedBoardId);
      })
      .catch(() => {
        if (!active) return;
        setLoadedBoardId(resolvedBoardId);
        showToast("Could not load board. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [resolvedBoardId, revision]);

  if (resolvedBoardId !== loadedBoardId) {
    return <SkeletonLoader count={1} variant="title" label="Loading board title" />;
  }
  if (!resolvedBoardId) return <h1 class="board-title">Select a board</h1>;
  if (!board) return <h1 class="board-title">Board not found</h1>;

  return (
    <div class="row row-wrap" style={{ marginBottom: "var(--space-4)" }}>
      <h1 class="board-title" style={{ flex: 1, minWidth: 0 }}>
        {board.title}
      </h1>
    </div>
  );
}
