import assert from "node:assert/strict";

import test from "node:test";

import { mediaIndexAfterDelete, stepMediaIndex } from "../src/media/viewer";

test("stepMediaIndex moves one image in either direction", () => {
  assert.equal(stepMediaIndex(1, 1, 3), 2);
  assert.equal(stepMediaIndex(1, -1, 3), 0);
});

test("stepMediaIndex stops at the ends instead of wrapping", () => {
  assert.equal(stepMediaIndex(0, -1, 3), 0);
  assert.equal(stepMediaIndex(2, 1, 3), 2);
});

test("stepMediaIndex keeps an empty list at zero", () => {
  assert.equal(stepMediaIndex(0, 1, 0), 0);
  assert.equal(stepMediaIndex(4, -1, 0), 0);
});

test("mediaIndexAfterDelete shows the next image", () => {
  assert.equal(mediaIndexAfterDelete(1, 2), 1);
});

test("mediaIndexAfterDelete steps back when the last image goes", () => {
  assert.equal(mediaIndexAfterDelete(2, 2), 1);
});

test("mediaIndexAfterDelete closes the viewer on an empty list", () => {
  assert.equal(mediaIndexAfterDelete(0, 0), null);
});
