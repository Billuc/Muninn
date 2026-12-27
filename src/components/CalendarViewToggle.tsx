import { h } from "preact";
import Icon from "./Icon";

export type CalendarViewMode = "month" | "week";

type CalendarViewToggleProps = {
  view: CalendarViewMode;
  onChange: (view: CalendarViewMode) => void;
};

const VIEW_OPTIONS = [
  { value: "month", label: "Month view", icon: "calendar-days" },
  { value: "week", label: "Week view", icon: "calendar-week" },
] as const;

export default function CalendarViewToggle({ view, onChange }: CalendarViewToggleProps) {
  return (
    <div class="calendar-view-toggle" role="group" aria-label="Calendar view">
      {VIEW_OPTIONS.map((option) => {
        const selected = view === option.value;
        return (
          <button
            key={option.value}
            type="button"
            class={
              selected ? "calendar-view-toggle-button is-selected" : "calendar-view-toggle-button"
            }
            aria-label={option.label}
            aria-pressed={selected}
            title={option.label}
            onClick={() => onChange(option.value)}
          >
            <Icon name={option.icon} />
          </button>
        );
      })}
    </div>
  );
}
