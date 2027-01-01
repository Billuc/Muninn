import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import type { Board } from "../data/models";
import { getBoard, getBoards } from "../data/storage";
import { findBacklinks } from "../data/wikilinks";
import { showToast } from "../components/toast";

/**
 * Shows the boards that link to the current board from their note blocks via
 * [[Board Title]] wiki links. Renders nothing when there are no backlinks.
 */
export default function BoardBacklinks({ boardId }: { boardId: string }) {
  const resolvedBoardId =
    boardId ||
    (typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("id") ?? ""));
  const [backlinks, setBacklinks] = useState<Board[]>([]);
  const [loaded, setLoaded] = useState(false);
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

  useEffect(() => {
    if (!resolvedBoardId) {
      setLoaded(true);
      return;
    }
    let active = true;
    Promise.all([getBoard(resolvedBoardId), getBoards()])
      .then(([board, boards]) => {
        if (!active) return;
        setBacklinks(board ? findBacklinks(boards, board.title) : []);
        setLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setLoaded(true);
        showToast("Could not load backlinks. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [resolvedBoardId, revision.value]);

  if (!loaded || backlinks.length === 0) return null;

  return (
    <section class="board-backlinks" aria-label="Linked from">
      <div class="card board-backlinks-card">
        <h2 class="board-backlinks-title">Linked from</h2>
        <ul class="board-backlinks-list">
          {backlinks.map((board) => (
            <li key={board.id}>
              <a class="board-backlinks-link" href={page("/board", { id: board.id })}>
                {board.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
