import { sharedSignal } from "noxt/runtime";

export type ToastMessage = { id: number; message: string };

const toastSignal = sharedSignal<ToastMessage | null>("muninn:toast", null);
let nextId = 0;

export function showToast(message: string): void {
  toastSignal.value = { id: ++nextId, message };
}

export function dismissToast(id: number): void {
  if (toastSignal.value?.id === id) {
    toastSignal.value = null;
  }
}

export function useToast() {
  return toastSignal;
}
