import assert from "node:assert/strict";
import test from "node:test";
import {
  COLOR_MODES,
  DEFAULT_COLOR_MODE,
  DEFAULT_THEME,
  THEMES,
  resolveColorMode,
  resolveTheme,
} from "../src/components/themeOptions";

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

test("resolveColorMode returns every available color mode", () => {
  for (const mode of COLOR_MODES) {
    assert.equal(resolveColorMode(mode), mode);
  }
});

test("resolveColorMode falls back to light for missing or unknown values", () => {
  assert.equal(DEFAULT_COLOR_MODE, "light");
  assert.equal(resolveColorMode(null), DEFAULT_COLOR_MODE);
  assert.equal(resolveColorMode(""), DEFAULT_COLOR_MODE);
  assert.equal(resolveColorMode("unknown"), DEFAULT_COLOR_MODE);
});
