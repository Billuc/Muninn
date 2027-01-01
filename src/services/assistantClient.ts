import { httpPost } from "./platform/httpClient";
import { getSecureItem } from "./platform/secureStorage";
import { isNative } from "./platform/platform";
import { parseAssistantActions } from "./assistantActions";
import { ASSISTANT_RESPONSE_FORMAT } from "./assistantSchema";
import type { AssistantAction, AssistantRequest } from "./assistantActions";

const MISTRAL_ENDPOINT = "https://api.mistral.ai/v1/chat/completions";
const DEFAULT_MODEL = "ministral-8b-latest";
const API_KEY_STORAGE_KEY = "mistral-api-key";
const MODEL_STORAGE_KEY = "mistral-model";

export type AssistantStatus = "ready" | "disabled" | "unavailable";
export type AssistantAvailability = AssistantStatus | "checking";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function systemPrompt(request: AssistantRequest): string {
  return [
    "Convert the user's request into Muninn actions. Return only data matching the schema.",
    "Supported actions: create_board, add_note, create_todo, and schedule_event.",
    "For board actions, boardId must exactly match the target board id; never invent an id.",
    "If the target board is null, only create_board is allowed.",
    "create_todo adds one item to the first existing to-do list or creates a list.",
    "schedule_event needs an ISO 8601 instant, an IANA time zone, and a positive duration.",
    "Use the supplied current instant and time zone to resolve relative dates.",
    "Return independent actions only; do not target a board created in the same response.",
    `Current instant: ${request.now}`,
    `User time zone: ${request.timeZone}`,
    `Target board: ${JSON.stringify(request.board)}`,
  ].join("\n");
}

function mistralContent(payload: unknown): string {
  if (!isRecord(payload) || !Array.isArray(payload.choices)) {
    throw new Error("Invalid Mistral response.");
  }
  const choice: unknown = payload.choices[0];
  if (!isRecord(choice) || !isRecord(choice.message)) {
    throw new Error("Invalid Mistral choice.");
  }
  if (typeof choice.message.content !== "string") {
    throw new Error("Invalid Mistral content.");
  }
  return choice.message.content;
}

function validatedActions(payload: unknown, request: AssistantRequest): AssistantAction[] {
  const actions = parseAssistantActions(JSON.parse(mistralContent(payload)));
  for (const action of actions) {
    if (action.type !== "create_board" && action.boardId !== request.board?.id) {
      throw new Error("Action target does not match the selected board.");
    }
  }
  return actions;
}

/**
 * Returns the stored Mistral API key, or undefined when not configured.
 * On native the key lives in encrypted platform storage (Keystore/Keychain);
 * on web it lives in localStorage. The key is read at request time so it
 * never appears in the client-side JS bundle.
 */
export async function getMistralApiKey(): Promise<string | undefined> {
  return getSecureItem(API_KEY_STORAGE_KEY);
}

/** Returns the stored Mistral model override, or undefined for the default. */
export async function getMistralModel(): Promise<string | undefined> {
  return getSecureItem(MODEL_STORAGE_KEY);
}

/**
 * Checks whether the assistant can be used on this platform.
 * Native: ready when an API key is stored, disabled otherwise.
 * Web: always unavailable (api.mistral.ai sends no CORS headers and the
 * API key cannot safely live in client-side JS).
 */
export async function getAssistantStatus(): Promise<AssistantStatus> {
  if (!isNative()) return "unavailable";
  const apiKey = await getMistralApiKey();
  return apiKey ? "ready" : "disabled";
}

/**
 * Sends the request to Mistral and returns validated actions.
 * Only available on native; on web this throws immediately.
 */
export async function requestAssistantActions(input: AssistantRequest): Promise<AssistantAction[]> {
  if (!isNative()) {
    throw new Error(
      "The AI assistant requires the native app. api.mistral.ai sends no CORS headers and the API key cannot be stored in client-side JS.",
    );
  }

  const apiKey = await getMistralApiKey();
  if (!apiKey) {
    throw new Error("Set your Mistral API key in Settings to enable the assistant.");
  }

  const model = (await getMistralModel()) ?? DEFAULT_MODEL;

  let response;
  try {
    response = await httpPost<unknown>(
      MISTRAL_ENDPOINT,
      {
        model,
        messages: [
          { role: "system", content: systemPrompt(input) },
          { role: "user", content: input.prompt },
        ],
        response_format: ASSISTANT_RESPONSE_FORMAT,
        max_tokens: 2_000,
        temperature: 0,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      },
    );
  } catch {
    throw new Error("Mistral could not be reached. No changes were made.");
  }

  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Mistral returned status ${response.status}. No changes were made.`);
  }

  try {
    return validatedActions(response.data, input);
  } catch {
    throw new Error("Mistral returned an invalid response. No changes were made.");
  }
}
