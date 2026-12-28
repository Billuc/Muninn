import { h } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import useBoardChanges from "../components/useBoardChanges";
import { getBoards, sortBoards } from "../data/storage";
import { collectTags, filterByTag } from "../data/tags";
import type { Board } from "../data/models";
import BoardCard from "../components/BoardCard";
import TagFilterBar from "../components/TagFilterBar";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  // Unfiltered: every commit bumps updatedAt, which the list sorts by.
  const revision = useBoardChanges();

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
  }, [revision]);

  const allTags = useMemo(() => collectTags(boards), [boards]);
  const visible = useMemo(() => filterByTag(boards, filterTag), [boards, filterTag]);

  useEffect(() => {
    if (filterTag && !allTags.some((tag) => tag.toLowerCase() === filterTag.toLowerCase())) {
      setFilterTag(null);
    }
  }, [allTags, filterTag]);

  if (loading) {
    return <SkeletonLoader count={3} variant="card" class="board-grid" label="Loading boards" />;
  }

  if (boards.length === 0) {
    return <p class="empty-state">No boards yet. Create one above to get started.</p>;
  }

  return (
    <div style={{ marginTop: "var(--space-5)" }}>
      <TagFilterBar tags={allTags} active={filterTag} onSelect={setFilterTag} />
      {visible.length === 0 ? (
        <p class="empty-state">No boards with tag “{filterTag}”.</p>
      ) : (
        <div class="board-grid">
          {visible.map((board) => (
            <BoardCard key={board.id} board={board} onTagClick={setFilterTag} />
          ))}
        </div>
      )}
    </div>
  );
}
