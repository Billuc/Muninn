export const THEMES = [
  { id: "daydream", name: "Daydream", description: "Lavender and sky in a stronger gradient." },
  { id: "sunset", name: "Sunset", description: "Peach and rose with a warm glow." },
  { id: "lagoon", name: "Lagoon", description: "Mint and aqua with a cool breeze." },
] as const;

export const COLOR_MODES = ["light", "dark"] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type ThemeDefinition = (typeof THEMES)[number];
export type ColorMode = (typeof COLOR_MODES)[number];

export const DEFAULT_THEME: ThemeId = "daydream";
export const DEFAULT_COLOR_MODE: ColorMode = "light";
export const THEME_STORAGE_KEY = "muninn-theme";
export const COLOR_MODE_STORAGE_KEY = "muninn-color-mode";
export const THEME_IDS: ThemeId[] = THEMES.map((theme) => theme.id);

export function resolveTheme(value: string | null): ThemeId {
  return THEMES.find((theme) => theme.id === value)?.id ?? DEFAULT_THEME;
}

export function resolveColorMode(value: string | null): ColorMode {
  return COLOR_MODES.find((mode) => mode === value) ?? DEFAULT_COLOR_MODE;
}
