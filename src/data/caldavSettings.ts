export type CalDAVAuthMethod = "none" | "basic" | "bearer";

export interface CalDAVSettings {
  id: string;
  serverUrl: string;
  authMethod: CalDAVAuthMethod;
  username: string;
  password: string;
  token: string;
}

export const CALDAV_SETTINGS_ID = "caldav";

export function emptyCalDAVSettings(): CalDAVSettings {
  return {
    id: CALDAV_SETTINGS_ID,
    serverUrl: "",
    authMethod: "basic",
    username: "",
    password: "",
    token: "",
  };
}

export function normalizeCalDAVSettings(settings: CalDAVSettings): CalDAVSettings {
  return {
    ...settings,
    serverUrl: settings.serverUrl.trim(),
    username: settings.username.trim(),
    token: settings.token.trim(),
  };
}

export function caldavSettingsError(settings: CalDAVSettings): string | undefined {
  let url: URL;
  try {
    url = new URL(settings.serverUrl.trim());
  } catch {
    return "Enter a valid CalDAV calendar URL.";
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return "The calendar URL must use HTTP or HTTPS.";
  }
  if (url.username || url.password) {
    return "Enter credentials in their fields instead of the calendar URL.";
  }
  if (settings.authMethod === "basic" && !settings.username.trim()) {
    return "Enter the CalDAV username.";
  }
  if (settings.authMethod === "basic" && !settings.password) {
    return "Enter the CalDAV password.";
  }
  if (settings.authMethod === "bearer" && !settings.token.trim()) {
    return "Enter the CalDAV bearer token.";
  }
  return undefined;
}
