import { h } from "preact";
import Field from "./ui/Field";
import Input from "./ui/Input";

type EventReminderFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

export default function EventReminderField({ value, onChange }: EventReminderFieldProps) {
  return (
    <div class="event-reminder-field">
      <Field label="Reminder (minutes before)" class="event-line-field">
        <Input
          type="number"
          min="0"
          step="1"
          class="event-line-input"
          placeholder="No reminder"
          value={value}
          onInput={(event) => onChange((event.target as HTMLInputElement).value)}
        />
      </Field>
      <p class="event-hint">Leave blank for no alarm. Calendar apps display saved reminders.</p>
    </div>
  );
}
