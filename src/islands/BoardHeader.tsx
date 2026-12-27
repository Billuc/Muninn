import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { getBoard, getBoards } from "../data/storage";
import { collectTags } from "../data/tags";
import { boardService } from "../services/boardService";
import type { Board } from "../data/models";
import SkeletonLoader from "../components/SkeletonLoader";
import TagEditor from "../components/TagEditor";
import { showToast } from "../components/toast";

export default function BoardHeader({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [board, setBoard] = useState<Board>();
  const [loadedBoardId, setLoadedBoardId] = useState<string | null>(null);
  const [allTags, setAllTags] = useState<string[]>([]);
  const revision = sharedSignal("muninn:boardRevision", 0);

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
  }, [resolvedBoardId, revision.value]);

  useEffect(() => {
    let active = true;
    getBoards()
      .then((boards) => {
        if (active) setAllTags(collectTags(boards));
      })
      .catch(() => {
        // Suggestions are optional; the editor still accepts free-form tags.
      });
    return () => {
      active = false;
    };
  }, [revision.value]);

  async function saveTags(tags: string[]) {
    const updated = await boardService.setTags(resolvedBoardId, tags);
    if (updated) setBoard(updated);
  }

  if (resolvedBoardId !== loadedBoardId) {
    return <SkeletonLoader count={1} variant="title" label="Loading board title" />;
  }
  if (!resolvedBoardId) return <h1>Select a board</h1>;
  if (!board) return <h1>Board not found</h1>;

  return (
    <div style={{ marginBottom: "var(--space-4)" }}>
      <div class="row row-wrap">
        <h1 style={{ flex: 1, minWidth: 0 }}>{board.title}</h1>
      </div>
      <TagEditor
        tags={board.tags}
        suggestions={allTags}
        onChange={saveTags}
        label="Add a tag to this board"
      />
    </div>
  );
}
