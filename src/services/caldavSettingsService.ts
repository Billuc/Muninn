import { database } from "../data/database";
import type { Database } from "../data/database";
import {
  CALDAV_SETTINGS_ID,
  emptyCalDAVSettings,
  normalizeCalDAVSettings,
} from "../data/caldavSettings";
import type { CalDAVSettings } from "../data/caldavSettings";

export function createCalDAVSettingsService(db: Database = database) {
  return {
    async get(): Promise<CalDAVSettings> {
      const saved = await db.get("settings", CALDAV_SETTINGS_ID);
      return saved ? { ...emptyCalDAVSettings(), ...saved } : emptyCalDAVSettings();
    },

    async save(settings: CalDAVSettings): Promise<void> {
      await db.save("settings", {
        ...normalizeCalDAVSettings(settings),
        id: CALDAV_SETTINGS_ID,
      });
    },

    async clear(): Promise<void> {
      await db.delete("settings", CALDAV_SETTINGS_ID);
    },
  };
}

export type CalDAVSettingsService = ReturnType<typeof createCalDAVSettingsService>;

export const caldavSettingsService = createCalDAVSettingsService();
