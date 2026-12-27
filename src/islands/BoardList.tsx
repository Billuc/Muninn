import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { getBoards, sortBoards } from "../data/storage";
import type { Board } from "../data/models";
import BoardCard from "../components/BoardCard";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const revision = sharedSignal("muninn:boardsRevision", 0);

  useEffect(() => {
    let active = true;
    getBoards()
      .then((value) => {
        if (!active) return;
        setBoards(sortBoards(value));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        showToast("Could not load boards. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [revision.value]);

  if (loading) {
    return <SkeletonLoader count={3} variant="card" class="board-grid" label="Loading boards" />;
  }

  if (boards.length === 0) {
    return <p class="empty-state">No boards yet. Create one above to get started.</p>;
  }

  return (
    <div class="board-grid" style={{ marginTop: "var(--space-5)" }}>
      {boards.map((board) => (
        <BoardCard key={board.id} board={board} />
      ))}
    </div>
  );
}
