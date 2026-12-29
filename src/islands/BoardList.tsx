import { h } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import useBoardChanges from "../components/useBoardChanges";
import { getBoards, sortBoards } from "../data/storage";
import { collectTags, filterByTag } from "../data/tags";
import type { BoardChange } from "../data/boardRepository";
import type { Board } from "../data/models";
import BoardCard from "../components/BoardCard";
import TagFilterBar from "../components/TagFilterBar";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

/**
 * Applies a change event to the listed boards without re-reading: content and
 * structure events only bump updatedAt (the list shows no block data), and
 * deleted removes the board. Meta and created events are handled with a full
 * reload instead (title, favorite, tags and membership change).
 */
function applyChange(boards: Board[], change: BoardChange): Board[] {
  if (change.kind === "deleted") return boards.filter((board) => board.id !== change.boardId);
  const updatedAt = change.updatedAt;
  if (updatedAt === undefined) return boards;
  return sortBoards(
    boards.map((board) => (board.id === change.boardId ? { ...board, updatedAt } : board)),
  );
}

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  // Full reload on mount and on meta/created: title, favorite, tags, membership.
  useBoardChanges(
    (_, isCurrent) => {
      getBoards()
        .then((value) => {
          if (!isCurrent()) return;
          setBoards(sortBoards(value));
          setLoading(false);
        })
        .catch(() => {
          if (!isCurrent()) return;
          setLoading(false);
          showToast("Could not load boards. Please try again.");
        });
    },
    undefined,
    ["meta", "created"],
  );

  // Content, structure and deleted events update state incrementally from their
  // payload; the mount call is a no-op (initial load handled above).
  useBoardChanges(
    (change) => {
      if (!change) return;
      setBoards((current) => applyChange(current, change));
    },
    undefined,
    ["content", "structure", "deleted"],
  );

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
