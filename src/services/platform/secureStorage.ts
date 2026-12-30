import { invoke } from "@tauri-apps/api/core";

import { isNative } from "./platform";

const memorySecrets = new Map<string, string>();

export async function setSecret(key: string, value: string): Promise<void> {
  if (isNative()) {
    await invoke("save_secret", { key, value });
    return;
  }
  memorySecrets.set(key, value);
}

export async function hasSecret(key: string): Promise<boolean> {
  if (isNative()) {
    return invoke<boolean>("has_secret", { key });
  }
  return memorySecrets.has(key);
}

export async function removeSecret(key: string): Promise<void> {
  if (isNative()) {
    await invoke("remove_secret", { key });
    return;
  }
  memorySecrets.delete(key);
}

export function readMemorySecret(key: string): string | undefined {
  return memorySecrets.get(key);
}
