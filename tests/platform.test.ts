import assert from "node:assert/strict";
import test from "node:test";

import { getPlatform, isNative } from "../src/services/platform/platform";

test("platform is web outside a Tauri webview", () => {
  assert.equal(getPlatform(), "web");
  assert.equal(isNative(), false);
});
