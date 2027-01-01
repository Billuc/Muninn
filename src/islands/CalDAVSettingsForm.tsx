import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { caldavSettingsError, emptyCalDAVSettings } from "../data/caldavSettings";
import type { CalDAVSettings } from "../data/caldavSettings";
import { CalDAVClient } from "../services/caldavClient";
import { caldavSettingsService } from "../services/caldavSettingsService";
import { isNative } from "../services/platform/platform";
import CalDAVCredentialFields from "../components/CalDAVCredentialFields";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import Input from "../components/ui/Input";

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    // Detect CORS / network failures on web and surface a helpful message.
    if (error.message === "Failed to fetch" || error.message.includes("NetworkError")) {
      return "Could not reach the CalDAV server. On the web app, the server must allow cross-origin requests (CORS). Use the native Android/iOS app for servers without CORS support.";
    }
    return error.message;
  }
  return "The CalDAV request failed.";
}

export default function CalDAVSettingsForm() {
  const [settings, setSettings] = useState<CalDAVSettings>(emptyCalDAVSettings);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const native = isNative();

  useEffect(() => {
    let active = true;
    void caldavSettingsService
      .get()
      .then((saved) => {
        if (active) setSettings(saved);
      })
      .catch((reason: unknown) => {
        if (active) setError(errorMessage(reason));
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  function update(patch: Partial<CalDAVSettings>): void {
    setSettings({ ...settings, ...patch });
    setNotice("");
    setError("");
  }

  function validate(): boolean {
    const validationError = caldavSettingsError(settings);
    setError(validationError ?? "");
    return !validationError;
  }

  function perform(action: () => Promise<void>, success: string): void {
    setBusy(true);
    setNotice("");
    setError("");
    void action()
      .then(() => setNotice(success))
      .catch((reason: unknown) => setError(errorMessage(reason)))
      .finally(() => setBusy(false));
  }

  function save(): void {
    if (!validate()) return;
    perform(
      () => caldavSettingsService.save(settings),
      native
        ? "Saved. New and edited events will sync via the native HTTP stack."
        : "Saved. New and edited events will sync from this browser.",
    );
  }

  function testConnection(): void {
    if (!validate()) return;
    perform(async () => {
      await caldavSettingsService.save(settings);
      await new CalDAVClient(settings).report();
    }, "Connection successful. The calendar accepted a REPORT request.");
  }

  function disable(): void {
    perform(async () => {
      await caldavSettingsService.clear();
      setSettings(emptyCalDAVSettings());
    }, "CalDAV sync disabled and stored credentials removed.");
  }

  if (!loaded) return <p class="caldav-settings-help">Loading CalDAV settings…</p>;

  return (
    <form
      class="caldav-settings card card-padded"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {!native ? (
        <p class="caldav-settings-help caldav-settings-warning">
          CalDAV sync works best in the native app, which bypasses browser CORS restrictions. On the
          web, your CalDAV server must explicitly allow cross-origin requests from this app's
          origin.
        </p>
      ) : null}
      <Field label="Calendar URL">
        <Input
          type="url"
          placeholder="https://example.com/caldav/user/calendar/"
          value={settings.serverUrl}
          disabled={busy}
          autoComplete="url"
          onInput={(event) => update({ serverUrl: (event.target as HTMLInputElement).value })}
        />
      </Field>
      <CalDAVCredentialFields settings={settings} disabled={busy} onUpdate={update} />
      <p class="caldav-settings-help">
        Use the calendar collection URL, not just the server root.{" "}
        {native
          ? "Requests go through the native HTTP stack (no CORS). Credentials are stored in encrypted platform storage."
          : "Requests go through the browser, so the CalDAV server must allow cross-origin requests. Credentials are stored in this browser's local storage."}{" "}
        Test saves the values above first, then sends a REPORT request.
      </p>
      <div class="caldav-settings-actions">
        <Button type="submit" size="sm" disabled={busy}>
          Save settings
        </Button>
        <Button variant="secondary" size="sm" disabled={busy} onClick={testConnection}>
          Test connection
        </Button>
        <Button variant="danger" size="sm" disabled={busy || !settings.serverUrl} onClick={disable}>
          Disable sync
        </Button>
      </div>
      {notice ? (
        <p class="caldav-settings-notice" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p class="caldav-settings-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
