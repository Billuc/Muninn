/**
 * Secure storage abstraction for credentials and secrets.
 *
 * On native (Android/iOS), this uses `@capacitor/preferences` which stores
 * data in encrypted shared preferences (Android Keystore) / Keychain (iOS),
 * keeping secrets out of client-side JS and IndexedDB.
 *
 * On web (PWA), this falls back to `localStorage`. In non-browser environments
 * (e.g. Node.js tests), an in-memory store is used.
 */

import { Preferences } from "@capacitor/preferences";
import { isNative } from "./platform";

const PREFIX = "muninn.secure.";

// In-memory fallback for environments without a functional localStorage
// (e.g. Node.js tests where localStorage exists but lacks setItem/getItem).
const memoryStore = new Map<string, string>();

function hasFunctionalLocalStorage(): boolean {
  return (
    typeof localStorage !== "undefined" &&
    typeof localStorage.setItem === "function" &&
    typeof localStorage.getItem === "function"
  );
}

function webGet(key: string): string | undefined {
  if (hasFunctionalLocalStorage()) return localStorage.getItem(key) ?? undefined;
  return memoryStore.get(key);
}

function webSet(key: string, value: string): void {
  if (hasFunctionalLocalStorage()) {
    localStorage.setItem(key, value);
  } else {
    memoryStore.set(key, value);
  }
}

function webRemove(key: string): void {
  if (hasFunctionalLocalStorage()) {
    localStorage.removeItem(key);
  } else {
    memoryStore.delete(key);
  }
}

function webKeys(): string[] {
  if (hasFunctionalLocalStorage()) {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key !== null) keys.push(key);
    }
    return keys;
  }
  return [...memoryStore.keys()];
}

/**
 * Stores a secret value securely.
 * On native, uses encrypted platform storage. On web, uses localStorage.
 */
export async function setSecureItem(key: string, value: string): Promise<void> {
  if (isNative()) {
    await Preferences.set({ key: PREFIX + key, value });
  } else {
    webSet(PREFIX + key, value);
  }
}

/**
 * Retrieves a secret value.
 * Returns undefined if the key does not exist.
 */
export async function getSecureItem(key: string): Promise<string | undefined> {
  if (isNative()) {
    const result = await Preferences.get({ key: PREFIX + key });
    return result.value ?? undefined;
  }
  return webGet(PREFIX + key);
}

/** Removes a secret value from secure storage. */
export async function removeSecureItem(key: string): Promise<void> {
  if (isNative()) {
    await Preferences.remove({ key: PREFIX + key });
  } else {
    webRemove(PREFIX + key);
  }
}

/** Removes all secret values stored by this app. */
export async function clearSecureStorage(): Promise<void> {
  if (isNative()) {
    await Preferences.clear();
  } else {
    for (const key of webKeys()) {
      if (key.startsWith(PREFIX)) {
        webRemove(key);
      }
    }
  }
}

/**
 * Checks whether secure storage is available on the current platform.
 * Always returns true; provided for API symmetry and future capability checks.
 */
export function isSecureStorageAvailable(): boolean {
  return true;
}
