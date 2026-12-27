import assert from "node:assert/strict";
import test from "node:test";

import {
  setSecureItem,
  getSecureItem,
  removeSecureItem,
  clearSecureStorage,
  isSecureStorageAvailable,
} from "../src/services/platform/secureStorage";

// These tests exercise the web code path (in-memory store in Node.js)
// since Capacitor is not available in the test environment.

test("secure storage stores and retrieves items", async () => {
  const key = "test-key";
  const value = "test-secret-value";

  await setSecureItem(key, value);
  const retrieved = await getSecureItem(key);

  assert.equal(retrieved, value);

  await removeSecureItem(key);
  const afterRemove = await getSecureItem(key);
  assert.equal(afterRemove, undefined);
});

test("secure storage returns undefined for missing keys", async () => {
  const result = await getSecureItem("nonexistent-key");
  assert.equal(result, undefined);
});

test("secure storage clear removes all app keys", async () => {
  await setSecureItem("key1", "value1");
  await setSecureItem("key2", "value2");

  await clearSecureStorage();

  assert.equal(await getSecureItem("key1"), undefined);
  assert.equal(await getSecureItem("key2"), undefined);
});

test("secure storage availability check returns true", () => {
  assert.equal(isSecureStorageAvailable(), true);
});
