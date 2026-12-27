import { caldavSettingsError } from "../data/caldavSettings";
import type { CalDAVSettings } from "../data/caldavSettings";
import { serializeCalendar } from "../data/icalendar";
import type { EventBlock } from "../data/models";

const REPORT_BODY = `<?xml version="1.0" encoding="utf-8"?>
<C:calendar-query xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav">
  <D:prop><D:getetag /><C:calendar-data /></D:prop>
  <C:filter><C:comp-filter name="VCALENDAR"><C:comp-filter name="VEVENT" /></C:comp-filter></C:filter>
</C:calendar-query>`;

function calendarUrl(serverUrl: string): string {
  const trimmed = serverUrl.trim();
  return new URL(trimmed.endsWith("/") ? trimmed : `${trimmed}/`).toString();
}

function basicToken(username: string, password: string): string {
  const bytes = new TextEncoder().encode(`${username}:${password}`);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function authorization(settings: CalDAVSettings): string | undefined {
  if (settings.authMethod === "basic") {
    return `Basic ${basicToken(settings.username.trim(), settings.password)}`;
  }
  if (settings.authMethod === "bearer") return `Bearer ${settings.token.trim()}`;
  return undefined;
}

export function caldavEventUrl(serverUrl: string, eventId: string): string {
  return new URL(`${encodeURIComponent(eventId)}.ics`, calendarUrl(serverUrl)).toString();
}

export class CalDAVClient {
  private readonly fetcher: typeof fetch;

  constructor(
    private readonly settings: CalDAVSettings,
    fetcher?: typeof fetch,
  ) {
    this.fetcher = fetcher ?? globalThis.fetch.bind(globalThis);
  }

  async putEvent(event: EventBlock): Promise<void> {
    await this.request("PUT", caldavEventUrl(this.settings.serverUrl, event.id), {
      body: serializeCalendar(event),
      headers: { "Content-Type": "text/calendar; charset=utf-8" },
    });
  }

  async deleteEvent(eventId: string): Promise<void> {
    await this.request("DELETE", caldavEventUrl(this.settings.serverUrl, eventId), {
      allowNotFound: true,
    });
  }

  async report(): Promise<string> {
    const response = await this.request("REPORT", calendarUrl(this.settings.serverUrl), {
      body: REPORT_BODY,
      headers: { "Content-Type": "application/xml; charset=utf-8", Depth: "1" },
    });
    return response.text();
  }

  private async request(
    method: "PUT" | "DELETE" | "REPORT",
    url: string,
    options: {
      body?: string;
      headers?: Record<string, string>;
      allowNotFound?: boolean;
    } = {},
  ): Promise<Response> {
    const validationError = caldavSettingsError(this.settings);
    if (validationError) throw new Error(validationError);
    const auth = authorization(this.settings);
    const response = await this.fetcher(url, {
      method,
      body: options.body,
      headers: { ...options.headers, ...(auth ? { Authorization: auth } : {}) },
    });
    if (!response.ok && !(options.allowNotFound && response.status === 404)) {
      throw new Error(`CalDAV ${method} failed: ${response.status} ${response.statusText}`.trim());
    }
    return response;
  }
}
