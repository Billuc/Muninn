import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import ThemeOption from "../components/ThemeOption";
import { DEFAULT_THEME, THEME_STORAGE_KEY, THEMES, resolveTheme } from "../components/themeOptions";
import type { ThemeId } from "../components/themeOptions";

function documentTheme(): ThemeId {
  return resolveTheme(document.documentElement.getAttribute("data-theme"));
}

export default function ThemePicker() {
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(DEFAULT_THEME);

  useEffect(() => {
    setSelectedTheme(documentTheme());
  }, []);

  function selectTheme(theme: ThemeId): void {
    setSelectedTheme(theme);
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }

  return (
    <fieldset class="theme-picker">
      <legend class="sr-only">Choose a theme</legend>
      {THEMES.map((theme) => (
        <ThemeOption
          key={theme.id}
          theme={theme}
          selected={selectedTheme === theme.id}
          onSelect={selectTheme}
        />
      ))}
    </fieldset>
  );
}
