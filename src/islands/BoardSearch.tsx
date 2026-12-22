import { h } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import { sharedSignal } from "noxt/runtime";
import { getBoards, sortBoards } from "../data/storage";
import { searchBoards } from "../data/search";
import type { Board } from "../data/models";
import Input from "../components/ui/Input";
import SearchResults from "../components/SearchResults";

export default function BoardSearch() {
  const [query, setQuery] = useState("");
  const [boards, setBoards] = useState<Board[]>([]);
  const revision = sharedSignal("muninn:boardsRevision", 0);

  useEffect(() => {
    getBoards().then((value) => setBoards(sortBoards(value)));
  }, [revision.value]);

  const results = useMemo(() => searchBoards(boards, query), [boards, query]);
  const searching = query.trim().length > 0;

  return (
    <section class="board-search" aria-label="Search boards and blocks">
      <Input
        type="search"
        ariaLabel="Search boards and blocks"
        placeholder="Search boards and blocks…"
        value={query}
        onInput={(event) => setQuery((event.target as HTMLInputElement).value)}
      />
      {searching && results.length === 0 ? (
        <p class="empty-state board-search-empty">No matches for “{query.trim()}”.</p>
      ) : null}
      {searching && results.length > 0 ? <SearchResults results={results} /> : null}
    </section>
  );
}
