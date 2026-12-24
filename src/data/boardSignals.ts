import { sharedSignal } from "noxt/runtime";
import type { Board } from "./models";

const boardRevision = sharedSignal("muninn:boardRevision", 0);
const boardsRevision = sharedSignal("muninn:boardsRevision", 0);

export function sharedSlot<T>(key: string, initialValue: T) {
  return sharedSignal(key, initialValue);
}

export function publishBoard(_board?: Board): void {
  boardRevision.value += 1;
  boardsRevision.value += 1;
}
