import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useUtilsContext } from "noxt/runtime";
import useBoardChanges from "../components/useBoardChanges";
import { getBoards, sortBoards } from "../data/storage";
import type { Board } from "../data/models";
import Icon from "../components/Icon";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

export default function FavoriteBoards() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  // Unfiltered: sorts by updatedAt, which every commit bumps.
  const revision = useBoardChanges();
  const { page } = useUtilsContext();

  useEffect(() => {
    let active = true;
    getBoards()
      .then((value) => {
        if (!active) return;
        setBoards(sortBoards(value).filter((board) => board.favorite));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        showToast("Could not load favorite boards. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [revision]);

  return (
    <section class="dashboard-widget">
      <h2>Favorite boards</h2>
      {loading ? (
        <SkeletonLoader count={3} variant="list" label="Loading favorite boards" />
      ) : boards.length === 0 ? (
        <p class="dashboard-empty">
          No favorite boards yet. Star a board from the <a href={page("/boards")}>boards page</a> to
          pin it here.
        </p>
      ) : (
        <ul class="dashboard-favorite-list">
          {boards.map((board) => (
            <li key={board.id}>
              <a href={page("/board", { id: board.id })}>
                <span class="dashboard-favorite-star">
                  <Icon name="star-filled" />
                </span>
                <span>{board.title}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
