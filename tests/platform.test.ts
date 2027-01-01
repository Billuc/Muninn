import assert from "node:assert/strict";
import test from "node:test";

import { getPlatform, isNative, isWeb } from "../src/services/platform/platform";

test("platform detection returns web in Node.js test environment", () => {
  // In Node.js, Capacitor is not available, so isNative() returns false
  assert.equal(isNative(), false);
  assert.equal(isWeb(), true);
  assert.equal(getPlatform(), "web");
});
