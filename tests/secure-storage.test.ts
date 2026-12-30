import assert from "node:assert/strict";
import test from "node:test";

import { hasSecret, removeSecret, setSecret } from "../src/services/platform/secureStorage";

test("secrets are kept in memory on web", async () => {
  assert.equal(await hasSecret("mistral"), false);
  await setSecret("mistral", "key");
  assert.equal(await hasSecret("mistral"), true);
  await removeSecret("mistral");
  assert.equal(await hasSecret("mistral"), false);
});

test("removing a missing secret is a no-op", async () => {
  await removeSecret("missing");
  assert.equal(await hasSecret("missing"), false);
});

test("secrets are isolated per key", async () => {
  await setSecret("a", "1");
  await setSecret("b", "2");
  assert.equal(await hasSecret("a"), true);
  assert.equal(await hasSecret("b"), true);
  await removeSecret("a");
  assert.equal(await hasSecret("a"), false);
  assert.equal(await hasSecret("b"), true);
  await removeSecret("b");
});
