import assert from "node:assert/strict";
import test from "node:test";

import {
  addTag,
  collectTags,
  filterByTag,
  normalizeTag,
  normalizeTags,
  removeTag,
  suggestTags,
} from "../src/data/tags";
import type { Board } from "../src/data/models";

function board(id: string, tags: string[]): Board {
  return {
    id,
    title: id,
    blocks: [],
    createdAt: 1,
    updatedAt: 1,
    favorite: false,
    tags,
  };
}

test("normalizeTag trims and collapses inner whitespace", () => {
  assert.equal(normalizeTag("  trip   to\tParis  "), "trip to Paris");
  assert.equal(normalizeTag("   "), "");
});

test("normalizeTags drops empty entries and deduplicates case-insensitively", () => {
  assert.deepEqual(normalizeTags([" work ", "", "Work", "personal", " work"]), [
    "work",
    "personal",
  ]);
});

test("addTag appends a normalized tag", () => {
  assert.deepEqual(addTag(["a"], "  b  "), ["a", "b"]);
});

test("addTag returns the same array for empty or duplicate input", () => {
  const tags = ["Work"];
  assert.equal(addTag(tags, "   "), tags);
  assert.equal(addTag(tags, "work"), tags);
});

test("removeTag removes the tag case-insensitively", () => {
  assert.deepEqual(removeTag(["Work", "personal"], "work"), ["personal"]);
  assert.deepEqual(removeTag(["Work"], "missing"), ["Work"]);
});

test("collectTags gathers distinct tags across boards, sorted", () => {
  const boards = [board("a", ["trip", "Work"]), board("b", ["work", "apple"])];

  assert.deepEqual(collectTags(boards), ["apple", "trip", "Work"]);
});

test("filterByTag returns every board for a null or empty tag", () => {
  const boards = [board("a", ["x"]), board("b", [])];

  assert.equal(filterByTag(boards, null), boards);
  assert.equal(filterByTag(boards, "  "), boards);
});

test("filterByTag keeps only boards carrying the tag, case-insensitively", () => {
  const boards = [board("a", ["Trip"]), board("b", ["work"]), board("c", ["trip", "work"])];

  assert.deepEqual(
    filterByTag(boards, "trip").map((item) => item.id),
    ["a", "c"],
  );
});

test("suggestTags matches the query and excludes selected tags", () => {
  const existing = ["apple", "apricot", "banana", "Work"];

  assert.deepEqual(suggestTags(existing, "ap", []), ["apple", "apricot"]);
  assert.deepEqual(suggestTags(existing, "", ["apple"]), ["apricot", "banana", "Work"]);
  assert.deepEqual(suggestTags(existing, "zzz", []), []);
});

test("suggestTags caps the number of suggestions", () => {
  const existing = Array.from({ length: 12 }, (_, index) => `tag-${index}`);

  assert.equal(suggestTags(existing, "tag", []).length, 8);
});
