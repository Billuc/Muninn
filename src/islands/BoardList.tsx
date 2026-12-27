import { h } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import { boardDeletionMessage, getBoards, sortBoards } from "../data/storage";
import { collectTags, filterByTag } from "../data/tags";
import { boardService } from "../services/boardService";
import type { Board } from "../data/models";
import BoardCard from "../components/BoardCard";
import TagFilterBar from "../components/TagFilterBar";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

export default function BoardList() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [editingTags, setEditingTags] = useState<string | null>(null);
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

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

  const allTags = useMemo(() => collectTags(boards), [boards]);
  const visible = useMemo(() => filterByTag(boards, filterTag), [boards, filterTag]);

  useEffect(() => {
    if (filterTag && !allTags.some((tag) => tag.toLowerCase() === filterTag.toLowerCase())) {
      setFilterTag(null);
    }
  }, [allTags, filterTag]);

  async function remove(board: Board) {
    if (!window.confirm(boardDeletionMessage(board))) return;
    await boardService.deleteBoard(board.id);
  }

  async function toggleFavorite(board: Board) {
    await boardService.setFavorite(board.id, !board.favorite);
  }

  async function saveTags(board: Board, tags: string[]) {
    // Update locally first so rapid successive edits build on fresh tags
    // instead of the props of the previous render.
    setBoards((current) =>
      current.map((item) => (item.id === board.id ? { ...item, tags } : item)),
    );
    await boardService.setTags(board.id, tags);
  }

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
            <BoardCard
              key={board.id}
              board={board}
              href={page("/board", { id: board.id })}
              suggestions={allTags}
              editingTags={editingTags === board.id}
              onToggleFavorite={() => toggleFavorite(board)}
              onDelete={() => remove(board)}
              onToggleEditTags={() => setEditingTags(editingTags === board.id ? null : board.id)}
              onTagsChange={(tags) => saveTags(board, tags)}
              onTagClick={setFilterTag}
            />
          ))}
        </div>
      )}
    </div>
  );
}
