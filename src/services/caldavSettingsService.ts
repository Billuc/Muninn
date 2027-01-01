import {
  CALDAV_CREDENTIAL_KEYS,
  CALDAV_SETTINGS_KEY,
  basicAuthCredential,
  emptyCalDAVSettings,
  normalizeCalDAVSettings,
} from "../data/caldavSettings";
import type { CalDAVSettings } from "../data/caldavSettings";
import { getSecureItem, removeSecureItem, setSecureItem } from "./platform/secureStorage";

/**
 * CalDAV settings persistence backed by secure storage.
 *
 * On native, secrets live in encrypted Keystore/Keychain storage via
 * Capacitor Preferences. On web, they fall back to localStorage. The full
 * settings JSON is stored under `CALDAV_SETTINGS_KEY`; the derived auth
 * credential (base64 `user:pass` or bearer token) is stored under the
 * well-known `CALDAV_CREDENTIAL_KEYS` entries so the HTTP layer can inject
 * the Authorization header by reference without the client handling secrets.
 */
export function createCalDAVSettingsService() {
  return {
    async get(): Promise<CalDAVSettings> {
      const json = await getSecureItem(CALDAV_SETTINGS_KEY);
      if (!json) return emptyCalDAVSettings();
      try {
        return { ...emptyCalDAVSettings(), ...(JSON.parse(json) as Partial<CalDAVSettings>) };
      } catch {
        return emptyCalDAVSettings();
      }
    },

    async save(settings: CalDAVSettings): Promise<void> {
      const normalized = normalizeCalDAVSettings(settings);
      await setSecureItem(CALDAV_SETTINGS_KEY, JSON.stringify(normalized));
      await storeCredential(normalized);
    },

    async clear(): Promise<void> {
      await removeSecureItem(CALDAV_SETTINGS_KEY);
      await removeSecureItem(CALDAV_CREDENTIAL_KEYS.basic);
      await removeSecureItem(CALDAV_CREDENTIAL_KEYS.bearer);
    },
  };
}

/** Stores the derived auth credential in secure storage for header injection. */
async function storeCredential(settings: CalDAVSettings): Promise<void> {
  if (settings.authMethod === "basic") {
    const credential = basicAuthCredential(settings.username.trim(), settings.password);
    await setSecureItem(CALDAV_CREDENTIAL_KEYS.basic, credential);
    await removeSecureItem(CALDAV_CREDENTIAL_KEYS.bearer);
  } else if (settings.authMethod === "bearer") {
    await setSecureItem(CALDAV_CREDENTIAL_KEYS.bearer, settings.token.trim());
    await removeSecureItem(CALDAV_CREDENTIAL_KEYS.basic);
  } else {
    await removeSecureItem(CALDAV_CREDENTIAL_KEYS.basic);
    await removeSecureItem(CALDAV_CREDENTIAL_KEYS.bearer);
  }
}

export type CalDAVSettingsService = ReturnType<typeof createCalDAVSettingsService>;

export const caldavSettingsService = createCalDAVSettingsService();
