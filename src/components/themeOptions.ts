export const THEMES = [
  { id: "dusk", name: "Dusk", description: "Warm lamplight for slow evenings." },
  { id: "ember", name: "Ember", description: "Toasty paper with a little spark." },
  { id: "tide", name: "Tide", description: "Cool, quiet, and easy on the eyes." },
  { id: "moss", name: "Moss", description: "Soft greens for a slower pace." },
  { id: "daydream", name: "Daydream", description: "Lavender and sky in a stronger gradient." },
  { id: "sunset", name: "Sunset", description: "Peach and rose with a warm glow." },
  { id: "lagoon", name: "Lagoon", description: "Mint and aqua with a cool breeze." },
  { id: "mochi", name: "Mochi", description: "Round, bright, and a little playful." },
  { id: "aurora", name: "Aurora", description: "Clean blue gradients with an airy feel." },
  { id: "nova", name: "Nova", description: "Electric yellow on charcoal, built for speed." },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type ThemeDefinition = (typeof THEMES)[number];

export const DEFAULT_THEME: ThemeId = "dusk";
export const THEME_STORAGE_KEY = "muninn-theme";
export const THEME_IDS: ThemeId[] = THEMES.map((theme) => theme.id);

export function resolveTheme(value: string | null): ThemeId {
  return THEMES.find((theme) => theme.id === value)?.id ?? DEFAULT_THEME;
}
