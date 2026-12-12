/** Accent presets an artist can pick for their public profile. Colors are applied via inline CSS variables. */
export const PROFILE_THEMES = {
  violet: { label: "Violet RISE", accent: "#6d33e0", soft: "#f5f1ff", to: "#f2674f" },
  coral: { label: "Coral", accent: "#e2553d", soft: "#fdeee9", to: "#f6a04d" },
  emerald: { label: "Smarald", accent: "#0f8a6a", soft: "#e8f7f2", to: "#2bb7a3" },
  ocean: { label: "Ocean", accent: "#1d5fd1", soft: "#eaf2ff", to: "#36b5e8" },
  night: { label: "Noapte", accent: "#2a2733", soft: "#f0eff3", to: "#7f4cef" },
  gold: { label: "Auriu", accent: "#a86a12", soft: "#fbf3e3", to: "#e0a732" },
} as const;

export type ProfileThemeKey = keyof typeof PROFILE_THEMES;
export const PROFILE_THEME_KEYS = Object.keys(PROFILE_THEMES) as ProfileThemeKey[];

export function profileTheme(key: string | null | undefined) {
  return PROFILE_THEMES[(key && key in PROFILE_THEMES ? key : "violet") as ProfileThemeKey];
}

/** CSS variables consumed by the public profile (`var(--pa)`, `var(--pa-soft)`, `var(--pa-to)`). */
export function themeStyle(key: string | null | undefined): React.CSSProperties {
  const th = profileTheme(key);
  return { "--pa": th.accent, "--pa-soft": th.soft, "--pa-to": th.to } as React.CSSProperties;
}
