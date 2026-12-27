import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import { caldavSettingsError, emptyCalDAVSettings } from "../data/caldavSettings";
import type { CalDAVSettings } from "../data/caldavSettings";
import { CalDAVClient } from "../services/caldavClient";
import { caldavSettingsService } from "../services/caldavSettingsService";
import CalDAVCredentialFields from "../components/CalDAVCredentialFields";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import Input from "../components/ui/Input";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The CalDAV request failed.";
}

export default function CalDAVSettingsForm() {
  const [settings, setSettings] = useState<CalDAVSettings>(emptyCalDAVSettings);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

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
      "Saved. New and edited events will sync from this browser.",
    );
  }

  function testConnection(): void {
    if (!validate()) return;
    perform(async () => {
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
        Use the calendar collection URL, not just the server root. Muninn connects directly from
        this browser, so the CalDAV server must allow cross-origin requests from this app.
        Credentials stay in this browser's IndexedDB. Test uses the values above; save to apply them
        to event sync.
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
