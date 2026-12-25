import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { sharedSignal, useUtilsContext } from "noxt/runtime";
import { getBoards, sortBoards } from "../data/storage";
import type { Board } from "../data/models";
import Icon from "../components/Icon";

export default function FavoriteBoards() {
  const [boards, setBoards] = useState<Board[]>([]);
  const revision = sharedSignal("muninn:boardsRevision", 0);
  const { page } = useUtilsContext();

  useEffect(() => {
    getBoards().then((value) => setBoards(sortBoards(value).filter((b) => b.favorite)));
  }, [revision.value]);

  return (
    <section class="dashboard-widget">
      <h2>Favorite boards</h2>
      {boards.length === 0 ? (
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
