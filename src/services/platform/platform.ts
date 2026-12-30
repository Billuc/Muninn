export type Platform = "web" | "native";

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export function getPlatform(): Platform {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window ? "native" : "web";
}

export function isNative(): boolean {
  return getPlatform() === "native";
}
