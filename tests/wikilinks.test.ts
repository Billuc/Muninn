import assert from "node:assert/strict";
import test from "node:test";

import {
  completeWikiLink,
  filterBoardsByTitle,
  findBacklinks,
  findBoardByTitle,
  parseWikiLinkTargets,
  splitWikiLinks,
  wikiLinkQueryAtCursor,
} from "../src/data/wikilinks";
import type { Board, Block } from "../src/data/models";

function board(id: string, title: string, blocks: Block[] = []): Board {
  return { id, title, blocks, createdAt: 100, updatedAt: 100, favorite: false, tags: [] };
}

function note(id: string, text: string): Block {
  return { id, type: "note", text };
}

// ---- splitWikiLinks ----

test("splitWikiLinks returns a single text segment when there are no links", () => {
  assert.deepEqual(splitWikiLinks("hello world"), [{ type: "text", value: "hello world" }]);
});

test("splitWikiLinks returns an empty array for empty text", () => {
  assert.deepEqual(splitWikiLinks(""), []);
});

test("splitWikiLinks extracts a link segment", () => {
  assert.deepEqual(splitWikiLinks("see [[Paris]] for details"), [
    { type: "text", value: "see " },
    { type: "link", value: "Paris" },
    { type: "text", value: " for details" },
  ]);
});

test("splitWikiLinks handles multiple links", () => {
  assert.deepEqual(splitWikiLinks("[[A]] and [[B]]"), [
    { type: "link", value: "A" },
    { type: "text", value: " and " },
    { type: "link", value: "B" },
  ]);
});

test("splitWikiLinks trims whitespace inside brackets", () => {
  assert.deepEqual(splitWikiLinks("[[  Paris  ]]"), [{ type: "link", value: "Paris" }]);
});

test("splitWikiLinks handles a link at the start and end", () => {
  assert.deepEqual(splitWikiLinks("[[A]]mid[[B]]"), [
    { type: "link", value: "A" },
    { type: "text", value: "mid" },
    { type: "link", value: "B" },
  ]);
});

test("splitWikiLinks ignores unclosed brackets", () => {
  assert.deepEqual(splitWikiLinks("see [[Paris for details"), [
    { type: "text", value: "see [[Paris for details" },
  ]);
});

test("splitWikiLinks ignores brackets spanning newlines", () => {
  assert.deepEqual(splitWikiLinks("[[Paris\nLondon]]"), [
    { type: "text", value: "[[Paris\nLondon]]" },
  ]);
});

test("splitWikiLinks ignores nested brackets", () => {
  assert.deepEqual(splitWikiLinks("[[a [[b]] c]]"), [
    { type: "text", value: "[[a " },
    { type: "link", value: "b" },
    { type: "text", value: " c]]" },
  ]);
});

// ---- parseWikiLinkTargets ----

test("parseWikiLinkTargets returns all link targets", () => {
  assert.deepEqual(parseWikiLinkTargets("[[A]] text [[B]]"), ["A", "B"]);
});

test("parseWikiLinkTargets returns empty array when no links", () => {
  assert.deepEqual(parseWikiLinkTargets("no links here"), []);
});

// ---- findBoardByTitle ----

test("findBoardByTitle matches case-insensitively", () => {
  const boards = [board("b1", "Trip to Paris")];
  assert.equal(findBoardByTitle(boards, "trip to paris")?.id, "b1");
  assert.equal(findBoardByTitle(boards, "TRIP TO PARIS")?.id, "b1");
});

test("findBoardByTitle ignores surrounding whitespace", () => {
  const boards = [board("b1", "Paris")];
  assert.equal(findBoardByTitle(boards, "  Paris  ")?.id, "b1");
});

test("findBoardByTitle returns undefined for unknown titles", () => {
  const boards = [board("b1", "Paris")];
  assert.equal(findBoardByTitle(boards, "London"), undefined);
});

test("findBoardByTitle returns undefined for empty titles", () => {
  const boards = [board("b1", "Paris")];
  assert.equal(findBoardByTitle(boards, ""), undefined);
  assert.equal(findBoardByTitle(boards, "   "), undefined);
});

// ---- findBacklinks ----

test("findBacklinks returns boards linking to the target title", () => {
  const boards = [
    board("b1", "Paris", [note("n1", "See [[Trip Planning]] for details")]),
    board("b2", "Trip Planning"),
    board("b3", "Work", [note("n2", "No links here")]),
  ];
  const result = findBacklinks(boards, "Trip Planning");
  assert.deepEqual(
    result.map((b) => b.id),
    ["b1"],
  );
});

test("findBacklinks matches case-insensitively", () => {
  const boards = [
    board("b1", "Paris", [note("n1", "See [[trip planning]]")]),
    board("b2", "Trip Planning"),
  ];
  const result = findBacklinks(boards, "Trip Planning");
  assert.deepEqual(
    result.map((b) => b.id),
    ["b1"],
  );
});

test("findBacklinks excludes the target board itself", () => {
  const boards = [board("b1", "Paris", [note("n1", "See [[Paris]]")])];
  assert.deepEqual(findBacklinks(boards, "Paris"), []);
});

test("findBacklinks returns empty when no boards link", () => {
  const boards = [board("b1", "Paris"), board("b2", "London")];
  assert.deepEqual(findBacklinks(boards, "Paris"), []);
});

test("findBacklinks ignores links in non-note blocks", () => {
  const boards = [
    board("b1", "Paris", [
      { id: "t1", type: "todo", items: [{ id: "i1", text: "[[London]]", completed: false }] },
    ]),
    board("b2", "London"),
  ];
  assert.deepEqual(findBacklinks(boards, "London"), []);
});

test("findBacklinks returns empty for empty target title", () => {
  const boards = [board("b1", "Paris", [note("n1", "[[ ]]")])];
  assert.deepEqual(findBacklinks(boards, ""), []);
});

test("findBacklinks finds multiple backlinks", () => {
  const boards = [
    board("b1", "A", [note("n1", "[[Target]]")]),
    board("b2", "B", [note("n2", "[[Target]]")]),
    board("b3", "Target"),
  ];
  const result = findBacklinks(boards, "Target");
  assert.deepEqual(
    result.map((b) => b.id),
    ["b1", "b2"],
  );
});

// ---- filterBoardsByTitle ----

test("filterBoardsByTitle returns all boards for empty query", () => {
  const boards = [board("b1", "Paris"), board("b2", "London")];
  assert.equal(filterBoardsByTitle(boards, "").length, 2);
  assert.equal(filterBoardsByTitle(boards, "   ").length, 2);
});

test("filterBoardsByTitle matches case-insensitive substring", () => {
  const boards = [
    board("b1", "Trip to Paris"),
    board("b2", "Weekly planner"),
    board("b3", "Paris 2"),
  ];
  const result = filterBoardsByTitle(boards, "paris");
  assert.deepEqual(
    result.map((b) => b.id),
    ["b1", "b3"],
  );
});

test("filterBoardsByTitle returns empty when nothing matches", () => {
  const boards = [board("b1", "Paris")];
  assert.deepEqual(filterBoardsByTitle(boards, "xyz"), []);
});

// ---- wikiLinkQueryAtCursor ----

test("wikiLinkQueryAtCursor returns query inside unclosed [[", () => {
  assert.equal(wikiLinkQueryAtCursor("see [[Par", 10), "Par");
});

test("wikiLinkQueryAtCursor returns empty string right after [[", () => {
  assert.equal(wikiLinkQueryAtCursor("see [[", 6), "");
});

test("wikiLinkQueryAtCursor returns null when no [[ before cursor", () => {
  assert.equal(wikiLinkQueryAtCursor("hello world", 5), null);
});

test("wikiLinkQueryAtCursor returns null after a closed link", () => {
  assert.equal(wikiLinkQueryAtCursor("[[Paris]] more", 12), null);
});

test("wikiLinkQueryAtCursor returns null when newline breaks the link", () => {
  assert.equal(wikiLinkQueryAtCursor("[[Par\nis", 7), null);
});

test("wikiLinkQueryAtCursor finds the nearest [[ before cursor", () => {
  assert.equal(wikiLinkQueryAtCursor("[[A]] and [[B", 13), "B");
});

// ---- completeWikiLink ----

test("completeWikiLink replaces unclosed query with full link", () => {
  const result = completeWikiLink("see [[Par", 10, "Paris");
  assert.equal(result.text, "see [[Paris]]");
  assert.equal(result.cursor, 13);
});

test("completeWikiLink consumes an existing closing ]]", () => {
  const result = completeWikiLink("see [[Par]] rest", 9, "Paris");
  assert.equal(result.text, "see [[Paris]] rest");
});

test("completeWikiLink works at the start of text", () => {
  const result = completeWikiLink("[[Par", 5, "Paris");
  assert.equal(result.text, "[[Paris]]");
  assert.equal(result.cursor, 9);
});

test("completeWikiLink preserves text after the cursor", () => {
  const result = completeWikiLink("see [[Par and more", 9, "Paris");
  assert.equal(result.text, "see [[Paris]] and more");
});
