import assert from "node:assert/strict";

import test from "node:test";

import {
  completedCount,
  patchTodoText,
  reorderTodos,
  todoDropIndex,
  todoEmptyText,
  visibleTodos,
  withoutCompleted,
} from "../src/data/todos";

import type { Board, TodoItem } from "../src/data/models";

const items: TodoItem[] = [
  { id: "a", text: "buy milk", completed: false },
  { id: "b", text: "ship issue 5", completed: true },
  { id: "c", text: "walk dog", completed: false },
  { id: "d", text: "old task", completed: true },
];

test("visibleTodos returns every item when completed ones are not hidden", () => {
  assert.deepEqual(visibleTodos(items, false), items);
});

test("visibleTodos drops only completed items when hiding", () => {
  assert.deepEqual(
    visibleTodos(items, true).map((item) => item.id),
    ["a", "c"],
  );
});

test("withoutCompleted deletes completed items and leaves the rest intact", () => {
  assert.deepEqual(
    withoutCompleted(items).map((item) => item.id),
    ["a", "c"],
  );
  assert.deepEqual(withoutCompleted(items)[0], { id: "a", text: "buy milk", completed: false });
  assert.equal(items.length, 4, "clearing must not mutate the original list");
});

test("withoutCompleted returns an empty list when everything is completed", () => {
  const done = items.filter((item) => item.completed);
  assert.deepEqual(withoutCompleted(done), []);
});

test("todoDropIndex uses row midpoints and clamps to the list boundaries", () => {
  const rects = [
    { top: 0, height: 40 },
    { top: 48, height: 40 },
    { top: 96, height: 40 },
  ];
  assert.equal(todoDropIndex(rects, 19), 0);
  assert.equal(todoDropIndex(rects, 21), 1);
  assert.equal(todoDropIndex(rects, 67), 1);
  assert.equal(todoDropIndex(rects, 69), 2);
  assert.equal(todoDropIndex(rects, 200), 3);
  assert.equal(todoDropIndex([], 200), 0);
});

test("reorderTodos moves visible items without mutating the input", () => {
  const result = reorderTodos(items, false, "c", 0);
  assert.deepEqual(
    result.map((item) => item.id),
    ["c", "a", "b", "d"],
  );
  assert.deepEqual(
    items.map((item) => item.id),
    ["a", "b", "c", "d"],
  );
});

test("reorderTodos keeps hidden completed items in their original slots", () => {
  const result = reorderTodos(items, true, "c", 0);
  assert.deepEqual(
    result.map((item) => item.id),
    ["c", "b", "a", "d"],
  );
  assert.equal(reorderTodos(items, true, "b", 0), items);
});

test("patchTodoText updates only the target text on the latest board", () => {
  const board: Board = {
    id: "board",
    title: "Board",
    createdAt: 1,
    updatedAt: 1,
    favorite: true,
    tags: [],
    blocks: [
      { id: "todo", type: "todo", items, hideCompleted: true },
      { id: "note", type: "note", text: "unchanged" },
    ],
  };

  const patched = patchTodoText(board, "todo", "a", "latest text");

  assert.equal(patched.blocks[0].type, "todo");
  if (patched.blocks[0].type !== "todo") return;
  assert.equal(patched.blocks[0].items[0].text, "latest text");
  assert.equal(patched.blocks[0].items[0].completed, false);
  assert.equal(patched.blocks[0].hideCompleted, true);
  assert.equal(patched.blocks[1], board.blocks[1]);
  assert.equal(board.blocks[0].type, "todo");
  if (board.blocks[0].type === "todo") assert.equal(board.blocks[0].items[0].text, "buy milk");
  assert.equal(patchTodoText(patched, "todo", "a", "latest text"), patched);
});

test("completedCount counts checked items", () => {
  assert.equal(completedCount(items), 2);
  assert.equal(completedCount(withoutCompleted(items)), 0);
});

test("todoEmptyText explains an empty block, a fully hidden block and a bare one", () => {
  assert.equal(todoEmptyText([], false), "No to-do items yet.");
  assert.equal(
    todoEmptyText(
      items.filter((item) => item.completed),
      true,
    ),
    "All items are checked and hidden.",
  );
  assert.equal(todoEmptyText(items, false), "No items to show.");
});
