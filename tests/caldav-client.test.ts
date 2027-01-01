import assert from "node:assert/strict";
import test from "node:test";

import type { CalDAVSettings } from "../src/data/caldavSettings";
import { CalDAVClient, caldavEventUrl } from "../src/services/caldavClient";

function settings(patch: Partial<CalDAVSettings> = {}): CalDAVSettings {
  return {
    id: "caldav",
    serverUrl: "https://caldav.example.test/calendars/personal",
    authMethod: "basic",
    username: "user",
    password: "pass",
    token: "",
    ...patch,
  };
}

test("caldavEventUrl builds the event URL from the calendar URL", () => {
  assert.equal(
    caldavEventUrl("https://caldav.example.test/calendar/", "event 1"),
    "https://caldav.example.test/calendar/event%201.ics",
  );
  assert.equal(
    caldavEventUrl("https://caldav.example.test/calendars/personal", "event 1"),
    "https://caldav.example.test/calendars/personal/event%201.ics",
  );
});

test("caldavEventUrl encodes special characters in event ids", () => {
  assert.equal(
    caldavEventUrl("https://example.test/cal/", "my event/1"),
    "https://example.test/cal/my%20event%2F1.ics",
  );
});

test("client validates settings before sending requests", async () => {
  const client = new CalDAVClient({ ...settings(), serverUrl: "" });
  await assert.rejects(client.report(), /valid CalDAV calendar URL/);
});

test("client validates basic auth requires username and password", async () => {
  const noUser = new CalDAVClient({ ...settings(), username: "" });
  await assert.rejects(noUser.report(), /username/);

  const noPass = new CalDAVClient({ ...settings(), password: "" });
  await assert.rejects(noPass.report(), /password/);
});

test("client validates bearer auth requires a token", async () => {
  const client = new CalDAVClient({
    ...settings(),
    authMethod: "bearer",
    token: "",
  });
  await assert.rejects(client.report(), /bearer token/);
});
