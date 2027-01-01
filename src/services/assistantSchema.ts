import { ACTION_FIELDS } from "./assistantActions";
import type { AssistantActionType } from "./assistantActions";

const stringSchema = (maxLength: number, allowEmpty = false) => ({
  type: "string",
  minLength: allowEmpty ? 0 : 1,
  maxLength,
});

const boardIdSchema = { type: "string", minLength: 1, maxLength: 200 };
const actionTypeSchema = (type: AssistantActionType) => ({ type: "string", enum: [type] });
const objectSchema = (properties: Record<string, unknown>, required: string[]) => ({
  type: "object",
  properties,
  required,
  additionalProperties: false,
});

export const ASSISTANT_ACTION_SCHEMA = objectSchema(
  {
    actions: {
      type: "array",
      minItems: 1,
      maxItems: 8,
      items: {
        oneOf: [
          objectSchema(
            { type: actionTypeSchema("create_board"), title: stringSchema(200) },
            ACTION_FIELDS.create_board,
          ),
          objectSchema(
            {
              type: actionTypeSchema("add_note"),
              boardId: boardIdSchema,
              title: stringSchema(200, true),
              text: stringSchema(10_000),
            },
            ACTION_FIELDS.add_note,
          ),
          objectSchema(
            {
              type: actionTypeSchema("create_todo"),
              boardId: boardIdSchema,
              text: stringSchema(500),
            },
            ACTION_FIELDS.create_todo,
          ),
          objectSchema(
            {
              type: actionTypeSchema("schedule_event"),
              boardId: boardIdSchema,
              title: stringSchema(200),
              startsAt: { type: "string", description: "ISO 8601 instant" },
              timeZone: { type: "string", description: "IANA time zone" },
              durationMinutes: { type: "integer", minimum: 1, maximum: 525_600 },
            },
            ACTION_FIELDS.schedule_event,
          ),
        ],
      },
    },
  },
  ["actions"],
);

export const ASSISTANT_RESPONSE_FORMAT = {
  type: "json_schema",
  json_schema: {
    name: "muninn_assistant_actions",
    strict: true,
    schema: ASSISTANT_ACTION_SCHEMA,
  },
} as const;
