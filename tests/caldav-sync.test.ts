import assert from "node:assert/strict";
import test from "node:test";

import { emptyCalDAVSettings } from "../src/data/caldavSettings";
import type { EventBlock } from "../src/data/models";
import { createCalDAVSyncService } from "../src/services/caldavSyncService";
import { flushTasks } from "./helpers/fakeDatabase";

function event(id: string): EventBlock {
  return {
    id,
    type: "event",
    title: id,
    startsAt: "2025-01-15T09:30:00.000Z",
    timeZone: "UTC",
    durationMinutes: 60,
    recurrence: null,
  };
}

test("does nothing until a calendar URL is configured", async () => {
  let clients = 0;
  const sync = createCalDAVSyncService(
    async () => emptyCalDAVSettings(),
    () => {
      clients += 1;
      throw new Error("should not construct a client");
    },
  );

  await sync.push(event("one"));
  await sync.remove("one");
  assert.equal(clients, 0);
});

test("pushes and deletes through the configured client in invocation order", async () => {
  const operations: string[] = [];
  let release = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const sync = createCalDAVSyncService(
    async () => ({ ...emptyCalDAVSettings(), serverUrl: "https://example.test/calendar" }),
    () => ({
      async putEvent(value) {
        operations.push(`push:start:${value.id}`);
        await gate;
        operations.push(`push:end:${value.id}`);
      },
      async deleteEvent(id) {
        operations.push(`remove:${id}`);
      },
    }),
  );

  const first = sync.push(event("one"));
  const second = sync.push(event("two"));
  const removed = sync.remove("one");
  await flushTasks();
  assert.deepEqual(operations, ["push:start:one"]);
  release();
  await Promise.all([first, second, removed]);
  assert.deepEqual(operations, [
    "push:start:one",
    "push:end:one",
    "push:start:two",
    "push:end:two",
    "remove:one",
  ]);
});
