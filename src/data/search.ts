import type { Block, Board } from "./models";

export type SearchMatchKind = "board-title" | "block-title" | "note" | "todo" | "event";

export interface SearchMatch {
  kind: SearchMatchKind;
  label: string;
  /** Block the match belongs to, null for board title matches. */
  blockId: string | null;
  snippet: string;
}

export interface BoardSearchResult {
  board: Board;
  matches: SearchMatch[];
}

const SNIPPET_RADIUS = 40;

const KIND_LABELS: Record<SearchMatchKind, string> = {
  "board-title": "Board title",
  "block-title": "Block title",
  note: "Note",
  todo: "To-do item",
  event: "Event",
};

/** Collapses whitespace so multi-line block text fits on a single line. */
function flatten(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function includesQuery(text: string, query: string): boolean {
  return text.toLowerCase().includes(query.toLowerCase());
}

/**
 * Extracts a snippet around the first case-insensitive occurrence of the
 * query, with ellipses on each side where text was cut off. Returns the
 * flattened text unchanged when the query does not occur in it.
 */
export function searchSnippet(text: string, query: string): string {
  const flat = flatten(text);
  const index = flat.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return flat;
  const start = Math.max(0, index - SNIPPET_RADIUS);
  const end = Math.min(flat.length, index + query.length + SNIPPET_RADIUS);
  const prefix = start > 0 ? "…" : "";
  const suffix = end < flat.length ? "…" : "";
  return `${prefix}${flat.slice(start, end)}${suffix}`;
}

/**
 * Matches a block's own title. Event titles are reported as event matches by
 * blockMatches instead, so they are excluded here to avoid duplicates.
 */
function blockTitleMatches(block: Block, query: string): SearchMatch[] {
  if (block.type === "event" || !block.title || !includesQuery(block.title, query)) {
    return [];
  }
  return [
    {
      kind: "block-title",
      label: KIND_LABELS["block-title"],
      blockId: block.id,
      snippet: searchSnippet(block.title, query),
    },
  ];
}

function blockMatches(block: Block, query: string): SearchMatch[] {
  const titleMatches = blockTitleMatches(block, query);
  if (block.type === "note" && includesQuery(block.text, query)) {
    return [
      ...titleMatches,
      {
        kind: "note",
        label: KIND_LABELS.note,
        blockId: block.id,
        snippet: searchSnippet(block.text, query),
      },
    ];
  }
  if (block.type === "todo") {
    return [
      ...titleMatches,
      ...block.items
        .filter((item) => includesQuery(item.text, query))
        .map((item) => ({
          kind: "todo" as const,
          label: KIND_LABELS.todo,
          blockId: block.id,
          snippet: searchSnippet(item.text, query),
        })),
    ];
  }
  if (block.type === "event" && includesQuery(block.title, query)) {
    return [
      {
        kind: "event",
        label: KIND_LABELS.event,
        blockId: block.id,
        snippet: searchSnippet(block.title, query),
      },
    ];
  }
  return titleMatches;
}

function boardMatches(board: Board, query: string): SearchMatch[] {
  const matches: SearchMatch[] = [];
  if (includesQuery(board.title, query)) {
    matches.push({
      kind: "board-title",
      label: KIND_LABELS["board-title"],
      blockId: null,
      snippet: searchSnippet(board.title, query),
    });
  }
  for (const block of board.blocks) {
    matches.push(...blockMatches(block, query));
  }
  return matches;
}

/**
 * Case-insensitive search across board titles, block titles, note text, to-do
 * item text and event titles. Results are grouped by board in the order boards
 * are given; boards without matches are omitted. Media and code block content
 * is not searched, only their titles.
 */
export function searchBoards(boards: Board[], query: string): BoardSearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const results: BoardSearchResult[] = [];
  for (const board of boards) {
    const matches = boardMatches(board, trimmed);
    if (matches.length > 0) results.push({ board, matches });
  }
  return results;
}
