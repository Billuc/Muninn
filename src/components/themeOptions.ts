export const THEMES = [
  { id: "daydream", name: "Daydream", description: "Lavender and sky in a stronger gradient." },
  { id: "sunset", name: "Sunset", description: "Peach and rose with a warm glow." },
  { id: "lagoon", name: "Lagoon", description: "Mint and aqua with a cool breeze." },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type ThemeDefinition = (typeof THEMES)[number];

export const DEFAULT_THEME: ThemeId = "daydream";
export const THEME_STORAGE_KEY = "muninn-theme";
export const THEME_IDS: ThemeId[] = THEMES.map((theme) => theme.id);

export function resolveTheme(value: string | null): ThemeId {
  return THEMES.find((theme) => theme.id === value)?.id ?? DEFAULT_THEME;
}
