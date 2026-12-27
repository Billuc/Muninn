import assert from "node:assert/strict";
import test from "node:test";

import { caldavSettingsError, emptyCalDAVSettings } from "../src/data/caldavSettings";
import { createCalDAVSettingsService } from "../src/services/caldavSettingsService";
import { FakeDatabase } from "./helpers/fakeDatabase";

test("stores, normalizes, loads and clears CalDAV credentials", async () => {
  const db = new FakeDatabase();
  const service = createCalDAVSettingsService(db);
  assert.deepEqual(await service.get(), emptyCalDAVSettings());

  await service.save({
    ...emptyCalDAVSettings(),
    serverUrl: "  https://caldav.example.test/calendar/  ",
    username: "  user  ",
    password: "pass",
    token: "  token  ",
  });

  const saved = await service.get();
  assert.equal(saved.serverUrl, "https://caldav.example.test/calendar/");
  assert.equal(saved.username, "user");
  assert.equal(saved.password, "pass");
  assert.equal(saved.token, "token");
  assert.equal(db.settings.size, 1);

  await service.clear();
  assert.deepEqual(await service.get(), emptyCalDAVSettings());
  assert.equal(db.settings.size, 0);
});

test("validates calendar URLs and the selected authentication method", () => {
  assert.match(caldavSettingsError(emptyCalDAVSettings()) ?? "", /valid CalDAV calendar URL/);
  assert.match(
    caldavSettingsError({ ...emptyCalDAVSettings(), serverUrl: "file:///calendar" }) ?? "",
    /HTTP or HTTPS/,
  );
  assert.match(
    caldavSettingsError({
      ...emptyCalDAVSettings(),
      serverUrl: "https://user:pass@example.test/calendar",
    }) ?? "",
    /credentials.*fields/,
  );
  assert.match(
    caldavSettingsError({
      ...emptyCalDAVSettings(),
      serverUrl: "https://example.test/calendar",
    }) ?? "",
    /username/,
  );
  assert.equal(
    caldavSettingsError({
      ...emptyCalDAVSettings(),
      serverUrl: "https://example.test/calendar",
      authMethod: "bearer",
      token: "token",
    }),
    undefined,
  );
  assert.equal(
    caldavSettingsError({
      ...emptyCalDAVSettings(),
      serverUrl: "http://localhost:5232/calendar",
      authMethod: "none",
    }),
    undefined,
  );
});
