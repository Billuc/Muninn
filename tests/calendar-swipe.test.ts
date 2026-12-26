import assert from "node:assert/strict";
import test from "node:test";
import { calendarSwipeDirection } from "../src/components/calendarSwipe";

test("a left swipe advances and a right swipe goes back", () => {
  assert.equal(calendarSwipeDirection({ x: 180, y: 100 }, { x: 80, y: 110 }), 1);
  assert.equal(calendarSwipeDirection({ x: 80, y: 100 }, { x: 180, y: 110 }), -1);
});

test("short swipes do not navigate", () => {
  assert.equal(calendarSwipeDirection({ x: 100, y: 100 }, { x: 130, y: 100 }), null);
});

test("mostly vertical gestures do not navigate", () => {
  assert.equal(calendarSwipeDirection({ x: 100, y: 80 }, { x: 160, y: 220 }), null);
});

test("horizontal intent must dominate vertical movement", () => {
  assert.equal(calendarSwipeDirection({ x: 200, y: 100 }, { x: 100, y: 140 }), 1);
});
