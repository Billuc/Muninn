import assert from "node:assert/strict";
import test from "node:test";

import { createBoardRepository } from "../src/data/boardRepository";
import { createBoardService } from "../src/components/useBoardService";
import type { BoardService } from "../src/components/useBoardService";
import type { Block } from "../src/data/models";
import { executeAssistantActions } from "../src/services/assistantExecutor";
import { FakeDatabase, makeBoard } from "./helpers/fakeDatabase";

function setup(blocks: Block[] = []) {
  const db = new FakeDatabase();
  db.boards.set("board", makeBoard("board", blocks));
  const repository = createBoardRepository({ db, now: () => 999 });
  const makeService = (boardId?: string): BoardService =>
    createBoardService(() => repository, boardId);
  const readBoard = (boardId: string) => Promise.resolve(db.boards.get(boardId));
  let nextId = 0;
  const id = () => `id-${++nextId}`;
  return { db, makeService, readBoard, id, now: () => 123 };
}

test("executor creates a board through the service layer", async () => {
  const { db, makeService, readBoard, id, now } = setup();
  const messages = await executeAssistantActions(
    [{ type: "create_board", title: "Trip" }],
    makeService,
    readBoard,
    id,
    now,
  );

  assert.deepEqual(messages, ["Created board “Trip”."]);
  assert.deepEqual(db.boards.get("id-1"), {
    id: "id-1",
    title: "Trip",
    blocks: [],
    createdAt: 123,
    updatedAt: 999,
    favorite: false,
    tags: [],
  });
});

test("executor adds notes and events to the target board", async () => {
  const { db, makeService, readBoard, id, now } = setup();
  await executeAssistantActions(
    [
      { type: "add_note", boardId: "board", title: "Packing", text: "Bring adapters" },
      {
        type: "schedule_event",
        boardId: "board",
        title: "Dinner",
        startsAt: "2027-04-05T08:30:00.000Z",
        timeZone: "Europe/Paris",
        durationMinutes: 90,
      },
    ],
    makeService,
    readBoard,
    id,
    now,
  );

  assert.deepEqual(db.boards.get("board")?.blocks, [
    { id: "id-1", type: "note", title: "Packing", text: "Bring adapters" },
    {
      id: "id-2",
      type: "event",
      title: "Dinner",
      startsAt: "2027-04-05T08:30:00.000Z",
      timeZone: "Europe/Paris",
      durationMinutes: 90,
      recurrence: null,
    },
  ]);
});

test("executor creates a to-do list and appends later items to it", async () => {
  const { db, makeService, readBoard, id, now } = setup();
  await executeAssistantActions(
    [
      { type: "create_todo", boardId: "board", text: "Book train" },
      { type: "create_todo", boardId: "board", text: "Pack adapters" },
    ],
    makeService,
    readBoard,
    id,
    now,
  );

  const blocks = db.boards.get("board")?.blocks;
  assert.equal(blocks?.length, 1);
  assert.deepEqual(blocks?.[0], {
    id: "id-2",
    type: "todo",
    items: [
      { id: "id-1", text: "Book train", completed: false },
      { id: "id-3", text: "Pack adapters", completed: false },
    ],
  });
});

test("executor stops after a failed action and reports earlier writes", async () => {
  const { db, makeService, readBoard, id, now } = setup();
  await assert.rejects(
    executeAssistantActions(
      [
        { type: "create_board", title: "Trip" },
        { type: "add_note", boardId: "missing", title: "", text: "Note" },
        { type: "create_board", title: "Never created" },
      ],
      makeService,
      readBoard,
      id,
      now,
    ),
    /1 earlier action\(s\) were applied/,
  );

  assert.equal(db.boards.has("id-1"), true);
  assert.equal(db.boards.has("id-3"), false);
  assert.equal(db.boards.has("missing"), false);
});
