import assert from "node:assert/strict";
import test from "node:test";

import type { CalDAVSettings } from "../src/data/caldavSettings";
import type { EventBlock } from "../src/data/models";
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

function event(): EventBlock {
  return {
    id: "event 1",
    type: "event",
    title: "Planning",
    startsAt: "2025-01-15T09:30:00.000Z",
    timeZone: "Europe/Paris",
    durationMinutes: 60,
    recurrence: null,
    reminderMinutes: 10,
  };
}

test("PUT sends a calendar object with Basic auth to the event URL", async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init });
    return new Response(null, { status: 204 });
  };
  const client = new CalDAVClient(settings(), fetcher);

  await client.putEvent(event());

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://caldav.example.test/calendars/personal/event%201.ics");
  assert.equal(calls[0].init?.method, "PUT");
  const headers = new Headers(calls[0].init?.headers);
  assert.equal(headers.get("Authorization"), "Basic dXNlcjpwYXNz");
  assert.equal(headers.get("Content-Type"), "text/calendar; charset=utf-8");
  assert.match(String(calls[0].init?.body), /BEGIN:VCALENDAR/);
  assert.match(String(calls[0].init?.body), /TRIGGER:-PT10M/);
  assert.equal(
    caldavEventUrl("https://caldav.example.test/calendar/", "event 1"),
    "https://caldav.example.test/calendar/event%201.ics",
  );
});

test("DELETE is idempotent when the remote event is already absent", async () => {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init });
    return new Response(null, { status: 404 });
  };

  await new CalDAVClient(settings(), fetcher).deleteEvent("event-1");

  assert.equal(calls[0].init?.method, "DELETE");
  assert.match(calls[0].url, /event-1\.ics$/);
});

test("REPORT uses Depth 1 and Bearer auth and returns the response XML", async () => {
  let init: RequestInit | undefined;
  const fetcher: typeof fetch = async (_input, requestInit) => {
    init = requestInit;
    return new Response("<multistatus />", { status: 207 });
  };
  const client = new CalDAVClient(
    settings({ authMethod: "bearer", token: "secret-token" }),
    fetcher,
  );

  assert.equal(await client.report(), "<multistatus />");
  assert.equal(init?.method, "REPORT");
  const headers = new Headers(init?.headers);
  assert.equal(headers.get("Depth"), "1");
  assert.equal(headers.get("Authorization"), "Bearer secret-token");
  assert.match(String(init?.body), /calendar-query/);
  assert.match(String(init?.body), /comp-filter name="VEVENT"/);
});

test("request failures include the method and HTTP status", async () => {
  const fetcher: typeof fetch = async () =>
    new Response(null, { status: 401, statusText: "Unauthorized" });
  const client = new CalDAVClient(settings(), fetcher);

  await assert.rejects(client.report(), /CalDAV REPORT failed: 401 Unauthorized/);
});
