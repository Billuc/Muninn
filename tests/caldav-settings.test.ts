import assert from "node:assert/strict";
import test from "node:test";

import {
  CALDAV_CREDENTIAL_KEYS,
  caldavSettingsError,
  emptyCalDAVSettings,
} from "../src/data/caldavSettings";
import { createCalDAVSettingsService } from "../src/services/caldavSettingsService";
import { clearSecureStorage, getSecureItem } from "../src/services/platform/secureStorage";

test("stores, normalizes, loads and clears CalDAV settings via secure storage", async () => {
  await clearSecureStorage();
  const service = createCalDAVSettingsService();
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

  // The derived Basic auth credential is stored under its well-known key.
  const credential = await getSecureItem(CALDAV_CREDENTIAL_KEYS.basic);
  assert.equal(credential, btoa("user:pass"));

  await service.clear();
  assert.deepEqual(await service.get(), emptyCalDAVSettings());
  assert.equal(await getSecureItem(CALDAV_CREDENTIAL_KEYS.basic), undefined);
  assert.equal(await getSecureItem(CALDAV_CREDENTIAL_KEYS.bearer), undefined);
});

test("stores bearer token credential under the bearer key", async () => {
  await clearSecureStorage();
  const service = createCalDAVSettingsService();

  await service.save({
    ...emptyCalDAVSettings(),
    serverUrl: "https://caldav.example.test/calendar/",
    authMethod: "bearer",
    token: "  secret-token  ",
  });

  assert.equal(await getSecureItem(CALDAV_CREDENTIAL_KEYS.bearer), "secret-token");
  assert.equal(await getSecureItem(CALDAV_CREDENTIAL_KEYS.basic), undefined);
  await clearSecureStorage();
});

test("clears stale credentials when auth method changes", async () => {
  await clearSecureStorage();
  const service = createCalDAVSettingsService();

  await service.save({
    ...emptyCalDAVSettings(),
    serverUrl: "https://caldav.example.test/calendar/",
    authMethod: "basic",
    username: "user",
    password: "pass",
  });
  assert.ok(await getSecureItem(CALDAV_CREDENTIAL_KEYS.basic));

  await service.save({
    ...emptyCalDAVSettings(),
    serverUrl: "https://caldav.example.test/calendar/",
    authMethod: "bearer",
    token: "token",
  });
  assert.equal(await getSecureItem(CALDAV_CREDENTIAL_KEYS.basic), undefined);
  assert.ok(await getSecureItem(CALDAV_CREDENTIAL_KEYS.bearer));
  await clearSecureStorage();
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
