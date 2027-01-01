import { createId, getBoard } from "../data/storage";
import { getBoardRepository } from "../data/boardRepository";
import { createBoardService } from "../components/useBoardService";
import type { BoardService } from "../components/useBoardService";
import type { Board } from "../data/models";
import type { AssistantAction } from "./assistantActions";

const ACTION_LABELS: Record<AssistantAction["type"], string> = {
  create_board: "Board creation",
  add_note: "Note creation",
  create_todo: "To-do creation",
  schedule_event: "Event scheduling",
};

type ServiceFactory = (boardId?: string) => BoardService;
type BoardReader = (boardId: string) => Promise<Board | undefined>;

function defaultServiceFactory(boardId?: string): BoardService {
  return createBoardService(getBoardRepository, boardId);
}

async function createBoard(
  action: Extract<AssistantAction, { type: "create_board" }>,
  service: BoardService,
  id: () => string,
  now: () => number,
): Promise<string | undefined> {
  const board = await service.createBoard({
    id: id(),
    title: action.title,
    blocks: [],
    createdAt: now(),
    favorite: false,
    tags: [],
  });
  return board ? `Created board “${board.title}”.` : undefined;
}

async function addNote(
  action: Extract<AssistantAction, { type: "add_note" }>,
  makeService: ServiceFactory,
  id: () => string,
): Promise<string | undefined> {
  const service = makeService(action.boardId);
  const board = await service.addBlock({
    id: id(),
    type: "note",
    title: action.title || undefined,
    text: action.text,
  });
  return board ? "Added the note." : undefined;
}

function hasItem(board: Board | undefined, blockId: string, itemId: string): boolean {
  const block = board?.blocks.find((candidate) => candidate.id === blockId);
  return block?.type === "todo" && block.items.some((item) => item.id === itemId);
}

async function createTodo(
  action: Extract<AssistantAction, { type: "create_todo" }>,
  makeService: ServiceFactory,
  readBoard: BoardReader,
  id: () => string,
): Promise<string | undefined> {
  const service = makeService(action.boardId);
  const board = await readBoard(action.boardId);
  const existing = board?.blocks.find((block) => block.type === "todo");
  const item = { id: id(), text: action.text, completed: false };
  if (!existing) {
    const blockId = id();
    const updated = await service.addBlock({
      id: blockId,
      type: "todo",
      items: [item],
    });
    return hasItem(updated, blockId, item.id) ? "Added the to-do item." : undefined;
  }
  const updated = await service.patchBlock(existing.id, (current) =>
    current.type === "todo" ? { ...current, items: [...current.items, item] } : current,
  );
  return hasItem(updated, existing.id, item.id) ? "Added the to-do item." : undefined;
}

async function scheduleEvent(
  action: Extract<AssistantAction, { type: "schedule_event" }>,
  makeService: ServiceFactory,
  id: () => string,
): Promise<string | undefined> {
  const service = makeService(action.boardId);
  const board = await service.addBlock({
    id: id(),
    type: "event",
    title: action.title,
    startsAt: action.startsAt,
    timeZone: action.timeZone,
    durationMinutes: action.durationMinutes,
    recurrence: null,
  });
  return board ? `Scheduled “${action.title}”.` : undefined;
}

async function applyAction(
  action: AssistantAction,
  makeService: ServiceFactory,
  readBoard: BoardReader,
  id: () => string,
  now: () => number,
): Promise<string | undefined> {
  if (action.type === "create_board") {
    return createBoard(action, makeService(), id, now);
  }
  if (action.type === "add_note") return addNote(action, makeService, id);
  if (action.type === "create_todo") return createTodo(action, makeService, readBoard, id);
  return scheduleEvent(action, makeService, id);
}

function failureMessage(action: AssistantAction, completed: number): string {
  const previous = completed > 0 ? ` ${completed} earlier action(s) were applied.` : "";
  return `${ACTION_LABELS[action.type]} failed. No further actions were applied.${previous}`;
}

export async function executeAssistantActions(
  actions: AssistantAction[],
  makeService: ServiceFactory = defaultServiceFactory,
  readBoard: BoardReader = getBoard,
  id: () => string = createId,
  now: () => number = Date.now,
): Promise<string[]> {
  const messages: string[] = [];
  for (const action of actions) {
    let message: string | undefined;
    try {
      message = await applyAction(action, makeService, readBoard, id, now);
    } catch {
      message = undefined;
    }
    if (!message) throw new Error(failureMessage(action, messages.length));
    messages.push(message);
  }
  return messages;
}
