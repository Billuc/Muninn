import { h } from "preact";
import { useUtilsContext } from "noxt/runtime";
import type { BoardSearchResult, SearchMatch } from "../data/search";
import Badge from "./ui/Badge";

export type SearchResultsProps = {
  results: BoardSearchResult[];
};

export default function SearchResults({ results }: SearchResultsProps) {
  const { page } = useUtilsContext();

  function matchHref(boardId: string, match: SearchMatch): string {
    if (match.blockId === null) return page("/board", { id: boardId });
    return page("/board", { id: boardId, block: match.blockId });
  }

  return (
    <div class="board-search-results">
      {results.map((result) => (
        <section class="board-search-group" key={result.board.id}>
          <h2 class="board-search-board-title">
            <a href={page("/board", { id: result.board.id })}>{result.board.title}</a>
          </h2>
          <ul class="board-search-match-list">
            {result.matches.map((match, index) => (
              <li key={`${match.blockId ?? "board"}-${index}`}>
                <a class="board-search-match" href={matchHref(result.board.id, match)}>
                  <Badge variant="primary">{match.label}</Badge>
                  <span class="board-search-snippet">{match.snippet}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
