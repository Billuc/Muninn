import type { Board } from "./models";

/** Normalizes a raw tag input: trims and collapses inner whitespace runs. */
export function normalizeTag(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

function tagKey(tag: string): string {
  return tag.toLowerCase();
}

/**
 * Normalizes a list of tags: trims each entry, drops empty ones and
 * deduplicates case-insensitively, keeping the first-seen casing.
 */
export function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of tags) {
    const tag = normalizeTag(raw);
    const key = tagKey(tag);
    if (!tag || seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
  }
  return result;
}

/**
 * Returns the tags with the raw tag appended, normalized. Returns the input
 * array unchanged when the tag is empty or already present.
 */
export function addTag(tags: string[], raw: string): string[] {
  const next = normalizeTags([...tags, raw]);
  return next.length === tags.length ? tags : next;
}

/** Returns the tags without the given tag, matched case-insensitively. */
export function removeTag(tags: string[], raw: string): string[] {
  const key = tagKey(normalizeTag(raw));
  return tags.filter((tag) => tagKey(tag) !== key);
}

/**
 * All distinct tags across the given boards, keeping the first-seen casing of
 * each tag, sorted alphabetically. Used for filter chips and suggestions.
 */
export function collectTags(boards: Board[]): string[] {
  const seen = new Map<string, string>();
  for (const board of boards) {
    for (const tag of board.tags) {
      const key = tagKey(tag);
      if (!seen.has(key)) seen.set(key, tag);
    }
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

/**
 * The boards carrying the given tag, matched case-insensitively. A null or
 * empty tag returns every board, preserving their order.
 */
export function filterByTag(boards: Board[], tag: string | null): Board[] {
  const key = tag ? tagKey(normalizeTag(tag)) : "";
  if (!key) return boards;
  return boards.filter((board) => board.tags.some((item) => tagKey(item) === key));
}

/**
 * Tag suggestions for the autocomplete: existing tags matching the query
 * (substring, case-insensitive), excluding tags already selected, capped at
 * eight entries.
 */
export function suggestTags(existing: string[], query: string, selected: string[]): string[] {
  const key = tagKey(normalizeTag(query));
  const chosen = new Set(selected.map(tagKey));
  return existing
    .filter((tag) => !chosen.has(tagKey(tag)))
    .filter((tag) => !key || tagKey(tag).includes(key))
    .slice(0, 8);
}
