/**
 * Platform detection utilities.
 * Determines whether the app is running as a native Capacitor app or as a PWA in the browser.
 */

import { Capacitor } from "@capacitor/core";

export type Platform = "web" | "android" | "ios";

/** Returns the current platform the app is running on. */
export function getPlatform(): Platform {
  const platform = Capacitor.getPlatform();
  if (platform === "android") return "android";
  if (platform === "ios") return "ios";
  return "web";
}

/** Returns true when running inside a native Capacitor shell (Android/iOS). */
export function isNative(): boolean {
  return Capacitor.isNativePlatform();
}

/** Returns true when running as a web app / PWA in a browser. */
export function isWeb(): boolean {
  return !isNative();
}
