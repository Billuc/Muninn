import { isTimeZone } from "../data/recurrence";

export type AssistantBoard = {
  id: string;
  title: string;
};

export type AssistantRequest = {
  prompt: string;
  board: AssistantBoard | null;
  now: string;
  timeZone: string;
};

export type AssistantAction =
  | { type: "create_board"; title: string }
  | { type: "add_note"; boardId: string; title: string; text: string }
  | { type: "create_todo"; boardId: string; text: string }
  | {
      type: "schedule_event";
      boardId: string;
      title: string;
      startsAt: string;
      timeZone: string;
      durationMinutes: number;
    };

export type AssistantActionType = AssistantAction["type"];

export const ACTION_FIELDS: Record<AssistantActionType, string[]> = {
  create_board: ["type", "title"],
  add_note: ["type", "boardId", "title", "text"],
  create_todo: ["type", "boardId", "text"],
  schedule_event: ["type", "boardId", "title", "startsAt", "timeZone", "durationMinutes"],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertFields(value: Record<string, unknown>, expected: string[]): void {
  const actual = Object.keys(value).sort();
  if (JSON.stringify(actual) !== JSON.stringify([...expected].sort())) {
    throw new Error("Invalid assistant action fields.");
  }
}

function stringField(
  value: Record<string, unknown>,
  key: string,
  maxLength: number,
  allowEmpty = false,
): string {
  const field = value[key];
  if (typeof field !== "string") throw new Error(`Invalid ${key}.`);
  const normalized = field.trim();
  if ((!allowEmpty && !normalized) || normalized.length > maxLength) {
    throw new Error(`Invalid ${key}.`);
  }
  return normalized;
}

function instantField(value: unknown): string {
  if (typeof value !== "string") throw new Error("Invalid instant.");
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.exec(
      value,
    );
  if (!match) throw new Error("Invalid instant.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const calendar = new Date(0);
  calendar.setUTCFullYear(year, month - 1, day);
  calendar.setUTCHours(0, 0, 0, 0);
  if (
    calendar.getUTCFullYear() !== year ||
    calendar.getUTCMonth() !== month - 1 ||
    calendar.getUTCDate() !== day
  ) {
    throw new Error("Invalid instant.");
  }
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) throw new Error("Invalid instant.");
  return new Date(timestamp).toISOString();
}

function timeZoneField(value: unknown): string {
  if (typeof value !== "string") throw new Error("Invalid time zone.");
  const timeZone = value.trim();
  if (!isTimeZone(timeZone)) throw new Error("Invalid time zone.");
  return timeZone;
}

function actionType(value: unknown): AssistantActionType {
  if (
    value === "create_board" ||
    value === "add_note" ||
    value === "create_todo" ||
    value === "schedule_event"
  ) {
    return value;
  }
  throw new Error("Invalid assistant action type.");
}

export function parseAssistantAction(value: unknown): AssistantAction {
  if (!isRecord(value)) throw new Error("Invalid assistant action.");
  const type = actionType(value.type);
  assertFields(value, ACTION_FIELDS[type]);
  if (type === "create_board") {
    return { type, title: stringField(value, "title", 200) };
  }
  if (type === "add_note") {
    return {
      type,
      boardId: stringField(value, "boardId", 200),
      title: stringField(value, "title", 200, true),
      text: stringField(value, "text", 10_000),
    };
  }
  if (type === "create_todo") {
    return {
      type,
      boardId: stringField(value, "boardId", 200),
      text: stringField(value, "text", 500),
    };
  }
  const durationMinutes = value.durationMinutes;
  if (
    typeof durationMinutes !== "number" ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    durationMinutes > 525_600
  ) {
    throw new Error("Invalid event duration.");
  }
  return {
    type,
    boardId: stringField(value, "boardId", 200),
    title: stringField(value, "title", 200),
    startsAt: instantField(value.startsAt),
    timeZone: timeZoneField(value.timeZone),
    durationMinutes,
  };
}

export function parseAssistantActions(value: unknown): AssistantAction[] {
  if (!isRecord(value)) throw new Error("Invalid assistant response.");
  assertFields(value, ["actions"]);
  if (!Array.isArray(value.actions) || value.actions.length < 1 || value.actions.length > 8) {
    throw new Error("Invalid assistant action count.");
  }
  return value.actions.map(parseAssistantAction);
}

function parseBoard(value: unknown): AssistantBoard | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new Error("Invalid target board.");
  assertFields(value, ["id", "title"]);
  return {
    id: stringField(value, "id", 200),
    title: stringField(value, "title", 200),
  };
}

export function parseAssistantRequest(value: unknown): AssistantRequest {
  if (!isRecord(value)) throw new Error("Invalid assistant request.");
  assertFields(value, ["prompt", "board", "now", "timeZone"]);
  return {
    prompt: stringField(value, "prompt", 4_000),
    board: parseBoard(value.board),
    now: instantField(value.now),
    timeZone: timeZoneField(value.timeZone),
  };
}
