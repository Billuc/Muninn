import type { Board } from "./models";

/** A segment of note text: either plain text or a [[wiki link]] target. */
export interface WikiLinkSegment {
  type: "text" | "link";
  /** Raw text for "text" segments, link target (without brackets) for "link". */
  value: string;
}

/** Matches [[Target]] where the target has no brackets or newlines. */
const WIKI_LINK_PATTERN = /\[\[([^[\]\n]+)\]\]/g;

/**
 * Splits text into alternating plain-text and wiki-link segments.
 * Link targets are trimmed; empty targets are kept as-is for the caller to
 * judge. Text without any [[...]] returns a single text segment.
 */
export function splitWikiLinks(text: string): WikiLinkSegment[] {
  const segments: WikiLinkSegment[] = [];
  let lastIndex = 0;
  for (const match of text.matchAll(WIKI_LINK_PATTERN)) {
    const index = match.index;
    if (index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, index) });
    }
    segments.push({ type: "link", value: match[1].trim() });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }
  return segments;
}

/** Extracts the targets of every [[...]] link in the text, trimmed. */
export function parseWikiLinkTargets(text: string): string[] {
  return splitWikiLinks(text)
    .filter((segment) => segment.type === "link")
    .map((segment) => segment.value);
}

/** Normalizes a title for comparison: trimmed and lowercased. */
function normalizeTitle(title: string): string {
  return title.trim().toLowerCase();
}

/** Finds a board by title, case-insensitive and ignoring surrounding whitespace. */
export function findBoardByTitle(boards: Board[], title: string): Board | undefined {
  const normalized = normalizeTitle(title);
  if (!normalized) return undefined;
  return boards.find((board) => normalizeTitle(board.title) === normalized);
}

/**
 * Returns the boards that link to the given title from any of their note
 * blocks, in the order the boards are given. The board whose title matches
 * the target is excluded so a board never lists itself as a backlink.
 */
export function findBacklinks(boards: Board[], targetTitle: string): Board[] {
  const normalized = normalizeTitle(targetTitle);
  if (!normalized) return [];
  return boards.filter(
    (board) =>
      normalizeTitle(board.title) !== normalized &&
      board.blocks.some(
        (block) =>
          block.type === "note" &&
          parseWikiLinkTargets(block.text).some((target) => normalizeTitle(target) === normalized),
      ),
  );
}

/**
 * Filters boards by a case-insensitive substring match on their title, for
 * the autocomplete picker. An empty query returns all boards.
 */
export function filterBoardsByTitle(boards: Board[], query: string): Board[] {
  const normalized = normalizeTitle(query);
  if (!normalized) return boards;
  return boards.filter((board) => board.title.toLowerCase().includes(normalized));
}

/**
 * Detects whether the cursor is inside an unclosed [[ wiki link and returns
 * the query typed so far. Returns null when the cursor is not in a link
 * context: no [[ before it, a ]] closes the link before the cursor, or a
 * newline breaks the link.
 */
export function wikiLinkQueryAtCursor(text: string, cursor: number): string | null {
  const beforeCursor = text.slice(0, cursor);
  const openIndex = beforeCursor.lastIndexOf("[[");
  if (openIndex === -1) return null;
  const between = beforeCursor.slice(openIndex + 2);
  if (between.includes("]]") || between.includes("\n")) return null;
  return between;
}

/**
 * Replaces the unclosed [[ query at the cursor with a complete [[Title]]
 * link. Any existing ]] right after the cursor is consumed. Returns the new
 * text and the cursor position just after the inserted link.
 */
export function completeWikiLink(
  text: string,
  cursor: number,
  title: string,
): { text: string; cursor: number } {
  const beforeCursor = text.slice(0, cursor);
  const openIndex = beforeCursor.lastIndexOf("[[");
  const afterCursor = text.slice(cursor);
  const closeIndex = afterCursor.indexOf("]]");
  const end = closeIndex === -1 ? cursor : cursor + closeIndex + 2;
  const inserted = `[[${title}]]`;
  const nextText = text.slice(0, openIndex) + inserted + text.slice(end);
  return { text: nextText, cursor: openIndex + inserted.length };
}
