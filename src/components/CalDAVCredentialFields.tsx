import { h } from "preact";
import type { CalDAVAuthMethod, CalDAVSettings } from "../data/caldavSettings";
import Field from "./ui/Field";
import Input from "./ui/Input";

type CalDAVCredentialFieldsProps = {
  settings: CalDAVSettings;
  disabled: boolean;
  onUpdate: (patch: Partial<CalDAVSettings>) => void;
};

export default function CalDAVCredentialFields({
  settings,
  disabled,
  onUpdate,
}: CalDAVCredentialFieldsProps) {
  return (
    <div class="caldav-settings-fields">
      <Field label="Authentication">
        <select
          class="input"
          value={settings.authMethod}
          disabled={disabled}
          onChange={(event) =>
            onUpdate({
              authMethod: (event.target as HTMLSelectElement).value as CalDAVAuthMethod,
            })
          }
        >
          <option value="basic">Username and password</option>
          <option value="bearer">Bearer token</option>
          <option value="none">No authentication</option>
        </select>
      </Field>
      {settings.authMethod === "basic" ? (
        <div class="caldav-settings-row">
          <Field label="Username">
            <Input
              value={settings.username}
              disabled={disabled}
              autoComplete="username"
              onInput={(event) => onUpdate({ username: (event.target as HTMLInputElement).value })}
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              value={settings.password}
              disabled={disabled}
              autoComplete="current-password"
              onInput={(event) => onUpdate({ password: (event.target as HTMLInputElement).value })}
            />
          </Field>
        </div>
      ) : null}
      {settings.authMethod === "bearer" ? (
        <Field label="Bearer token">
          <Input
            type="password"
            value={settings.token}
            disabled={disabled}
            autoComplete="off"
            onInput={(event) => onUpdate({ token: (event.target as HTMLInputElement).value })}
          />
        </Field>
      ) : null}
    </div>
  );
}
