import type { CalDAVSettings } from "../data/caldavSettings";
import type { EventBlock } from "../data/models";
import { CalDAVClient } from "./caldavClient";
import { caldavSettingsService } from "./caldavSettingsService";

export interface EventSync {
  push(event: EventBlock): Promise<void>;
  remove(eventId: string): Promise<void>;
}

type EventClient = Pick<CalDAVClient, "putEvent" | "deleteEvent">;
type ClientFactory = (settings: CalDAVSettings) => EventClient;

export function createCalDAVSyncService(
  getSettings: () => Promise<CalDAVSettings> = () => caldavSettingsService.get(),
  createClient: ClientFactory = (settings) => new CalDAVClient(settings),
): EventSync {
  let queue = Promise.resolve();

  async function client(): Promise<EventClient | undefined> {
    const settings = await getSettings();
    return settings.serverUrl.trim() ? createClient(settings) : undefined;
  }

  function enqueue(action: () => Promise<void>): Promise<void> {
    const result = queue.then(action, action);
    queue = result.catch(() => undefined);
    return result;
  }

  return {
    push(event: EventBlock): Promise<void> {
      return enqueue(async () => {
        const current = await client();
        if (current) await current.putEvent(event);
      });
    },

    remove(eventId: string): Promise<void> {
      return enqueue(async () => {
        const current = await client();
        if (current) await current.deleteEvent(eventId);
      });
    },
  };
}

export const caldavSyncService = createCalDAVSyncService();
