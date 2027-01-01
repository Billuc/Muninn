import { CALDAV_CREDENTIAL_KEYS, caldavSettingsError } from "../data/caldavSettings";
import type { CalDAVSettings } from "../data/caldavSettings";
import { serializeCalendar } from "../data/icalendar";
import type { EventBlock } from "../data/models";
import { httpRequest } from "./platform/httpClient";
import type { HttpAuthRef } from "./platform/httpClient";

const REPORT_BODY = `<?xml version="1.0" encoding="utf-8"?>
<C:calendar-query xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav">
  <D:prop><D:getetag /><C:calendar-data /></D:prop>
  <C:filter><C:comp-filter name="VCALENDAR"><C:comp-filter name="VEVENT" /></C:comp-filter></C:filter>
</C:calendar-query>`;

function calendarUrl(serverUrl: string): string {
  const trimmed = serverUrl.trim();
  return new URL(trimmed.endsWith("/") ? trimmed : `${trimmed}/`).toString();
}

/**
 * Returns the auth reference for the configured method, pointing at the
 * credential stored in secure storage. The HTTP layer resolves the actual
 * header value at request time.
 */
function authRef(settings: CalDAVSettings): HttpAuthRef | undefined {
  if (settings.authMethod === "basic") {
    return {
      secretKey: CALDAV_CREDENTIAL_KEYS.basic,
      header: "Authorization",
      scheme: "Basic",
    };
  }
  if (settings.authMethod === "bearer") {
    return {
      secretKey: CALDAV_CREDENTIAL_KEYS.bearer,
      header: "Authorization",
      scheme: "Bearer",
    };
  }
  return undefined;
}

export function caldavEventUrl(serverUrl: string, eventId: string): string {
  return new URL(`${encodeURIComponent(eventId)}.ics`, calendarUrl(serverUrl)).toString();
}

export class CalDAVClient {
  constructor(private readonly settings: CalDAVSettings) {}

  private validate(): void {
    const validationError = caldavSettingsError(this.settings);
    if (validationError) throw new Error(validationError);
  }

  async putEvent(event: EventBlock): Promise<void> {
    this.validate();
    await this.request("PUT", caldavEventUrl(this.settings.serverUrl, event.id), {
      body: serializeCalendar(event),
      headers: { "Content-Type": "text/calendar; charset=utf-8" },
    });
  }

  async deleteEvent(eventId: string): Promise<void> {
    this.validate();
    await this.request("DELETE", caldavEventUrl(this.settings.serverUrl, eventId), {
      allowNotFound: true,
    });
  }

  async report(): Promise<string> {
    this.validate();
    const response = await this.request("REPORT", calendarUrl(this.settings.serverUrl), {
      body: REPORT_BODY,
      headers: { "Content-Type": "application/xml; charset=utf-8", Depth: "1" },
    });
    return response.data as string;
  }

  private async request(
    method: "PUT" | "DELETE" | "REPORT",
    url: string,
    options: {
      body?: string;
      headers?: Record<string, string>;
      allowNotFound?: boolean;
    } = {},
  ): Promise<{ status: number; data: unknown }> {
    const response = await httpRequest({
      method,
      url,
      body: options.body,
      headers: options.headers,
      auth: authRef(this.settings),
      responseType: "text",
    });
    if (response.status >= 400 && !(options.allowNotFound && response.status === 404)) {
      throw new Error(`CalDAV ${method} failed: ${response.status}`.trim());
    }
    return response;
  }
}
