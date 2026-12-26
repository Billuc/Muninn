import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_THEME, THEMES, resolveTheme } from "../src/components/themeOptions";

test("resolveTheme returns every available theme", () => {
  for (const theme of THEMES) {
    assert.equal(resolveTheme(theme.id), theme.id);
  }
});

test("resolveTheme falls back to the default for missing or unknown values", () => {
  assert.equal(resolveTheme(null), DEFAULT_THEME);
  assert.equal(resolveTheme(""), DEFAULT_THEME);
  assert.equal(resolveTheme("unknown"), DEFAULT_THEME);
});

test("theme ids are unique", () => {
  const ids = THEMES.map((theme) => theme.id);
  assert.equal(new Set(ids).size, ids.length);
});
