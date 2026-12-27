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

if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => {
    showToast(event.message || "An unexpected error occurred");
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason: unknown = event.reason;
    const message = reason instanceof Error ? reason.message : String(reason);
    showToast(message || "An unexpected error occurred");
  });
}
