import assert from "node:assert/strict";
import test from "node:test";

import createDragAnnouncements from "../src/components/dragAnnouncements";
import type { DragItemNoun } from "../src/components/dragTypes";

const cases: { noun: DragItemNoun; label: string }[] = [
  { noun: "block", label: "Block" },
  { noun: "to-do", label: "To-do" },
];

for (const { noun, label } of cases) {
  test(`drag announcements use the ${noun} noun throughout`, () => {
    const messages: string[] = [];
    const announce = createDragAnnouncements(noun, (message) => messages.push(message));

    announce.position(1, 4);
    announce.moved(2, 4);
    announce.stayed(0);
    announce.cancelled();
    announce.saveError();

    assert.deepEqual(messages, [
      "Position 2 of 4.",
      `${label} moved to position 3 of 4.`,
      `${label} stayed at position 1.`,
      `${label} reordering cancelled.`,
      `The ${noun} order could not be saved.`,
    ]);
  });
}
