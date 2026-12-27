import { h } from "preact";

type DarkModeToggleProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export default function DarkModeToggle({ checked, onChange }: DarkModeToggleProps) {
  return (
    <label class="dark-mode-toggle">
      <span class="dark-mode-toggle-copy">
        <span class="dark-mode-toggle-label">Dark mode</span>
        <span class="dark-mode-toggle-description" id="dark-mode-description">
          Use the dark version of your selected theme.
        </span>
      </span>
      <input
        class="dark-mode-toggle-input"
        type="checkbox"
        role="switch"
        checked={checked}
        aria-label="Dark mode"
        aria-describedby="dark-mode-description"
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
      <span class="dark-mode-toggle-track" aria-hidden="true">
        <span class="dark-mode-toggle-thumb" />
      </span>
    </label>
  );
}
