import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import DarkModeToggle from "../components/DarkModeToggle";
import ThemeOption from "../components/ThemeOption";
import SkeletonLoader from "../components/SkeletonLoader";
import {
  COLOR_MODE_STORAGE_KEY,
  DEFAULT_COLOR_MODE,
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  THEMES,
  resolveColorMode,
  resolveTheme,
} from "../components/themeOptions";
import type { ColorMode, ThemeId } from "../components/themeOptions";

function documentTheme(): ThemeId {
  return resolveTheme(document.documentElement.getAttribute("data-theme"));
}

function documentColorMode(): ColorMode {
  return resolveColorMode(document.documentElement.getAttribute("data-color-mode"));
}

export default function ThemePicker() {
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(DEFAULT_THEME);
  const [colorMode, setColorMode] = useState<ColorMode>(DEFAULT_COLOR_MODE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSelectedTheme(documentTheme());
    setColorMode(documentColorMode());
    setLoading(false);
  }, []);

  function selectTheme(theme: ThemeId): void {
    setSelectedTheme(theme);
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }

  function selectColorMode(mode: ColorMode): void {
    setColorMode(mode);
    document.documentElement.setAttribute("data-color-mode", mode);
    localStorage.setItem(COLOR_MODE_STORAGE_KEY, mode);
  }

  function toggleColorMode(checked: boolean): void {
    selectColorMode(checked ? "dark" : "light");
  }

  if (loading) {
    return (
      <SkeletonLoader
        count={THEMES.length + 1}
        variant="theme"
        class="theme-settings"
        label="Loading theme settings"
      />
    );
  }

  return (
    <div class="theme-settings">
      <DarkModeToggle checked={colorMode === "dark"} onChange={toggleColorMode} />
      <fieldset class="theme-picker">
        <legend class="sr-only">Choose a theme</legend>
        {THEMES.map((theme) => (
          <ThemeOption
            key={theme.id}
            theme={theme}
            colorMode={colorMode}
            selected={selectedTheme === theme.id}
            onSelect={selectTheme}
          />
        ))}
      </fieldset>
    </div>
  );
}
