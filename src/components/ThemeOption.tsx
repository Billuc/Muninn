import { h } from "preact";
import Icon from "./Icon";
import ThemePreview from "./ThemePreview";
import type { ColorMode, ThemeDefinition, ThemeId } from "./themeOptions";

type ThemeOptionProps = {
  theme: ThemeDefinition;
  colorMode: ColorMode;
  selected: boolean;
  onSelect: (theme: ThemeId) => void;
};

export default function ThemeOption({ theme, colorMode, selected, onSelect }: ThemeOptionProps) {
  const descriptionId = `theme-${theme.id}-description`;

  return (
    <label
      class={`theme-option${selected ? " is-selected" : ""}`}
      data-theme={theme.id}
      data-color-mode={colorMode}
    >
      <input
        class="theme-option-input"
        type="radio"
        name="muninn-theme"
        value={theme.id}
        checked={selected}
        aria-label={theme.name}
        aria-describedby={descriptionId}
        onChange={() => onSelect(theme.id)}
      />
      <ThemePreview />
      <span class="theme-option-copy">
        <span class="theme-option-name">{theme.name}</span>
        <span class="theme-option-description" id={descriptionId}>
          {theme.description}
        </span>
      </span>
      <span class="theme-option-check" aria-hidden="true">
        <Icon name="check" />
      </span>
    </label>
  );
}
