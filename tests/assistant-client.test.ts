import assert from "node:assert/strict";
import test from "node:test";

import { getAssistantStatus, requestAssistantActions } from "../src/services/assistantClient";
import type { AssistantRequest } from "../src/services/assistantActions";

const input: AssistantRequest = {
  prompt: "Create a board called Trip",
  board: null,
  now: "2027-04-05T08:00:00.000Z",
  timeZone: "UTC",
};

// In Node.js tests, isNative() returns false (no Capacitor), so the client
// always takes the web path.

test("client reports unavailable on web", async () => {
  assert.equal(await getAssistantStatus(), "unavailable");
});

test("client rejects requests on web with a clear message", async () => {
  await assert.rejects(requestAssistantActions(input), {
    message:
      "The AI assistant requires the native app. api.mistral.ai sends no CORS headers and the API key cannot be stored in client-side JS.",
  });
});
