import { h } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { getBoards, sortBoards } from "../data/storage";
import { searchBoards } from "../data/search";
import type { Board } from "../data/models";
import Input from "../components/ui/Input";
import SearchResults from "../components/SearchResults";
import SkeletonLoader from "../components/SkeletonLoader";
import { showToast } from "../components/toast";

export default function BoardSearch() {
  const [query, setQuery] = useState("");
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
        showToast("Could not load search. Please try again.");
      });
    return () => {
      active = false;
    };
  }, [revision.value]);

  const results = useMemo(() => searchBoards(boards, query), [boards, query]);
  const searching = query.trim().length > 0;
  const showNoResults = !loading && searching && results.length === 0;
  const showResults = !loading && searching && results.length > 0;

  return (
    <section class="board-search" aria-label="Search boards and blocks">
      <Input
        type="search"
        ariaLabel="Search boards and blocks"
        placeholder="Search boards and blocks…"
        value={query}
        disabled={loading}
        onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
      />
      {loading ? (
        <SkeletonLoader
          count={1}
          variant="line"
          class="board-search-skeleton"
          label="Loading board search"
        />
      ) : null}
      {showNoResults ? (
        <p class="empty-state board-search-empty">No matches for “{query.trim()}”.</p>
      ) : null}
      {showResults ? <SearchResults results={results} /> : null}
    </section>
  );
}
