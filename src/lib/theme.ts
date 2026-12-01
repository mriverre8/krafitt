export const THEMES = ['dark', 'light'] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_COOKIE = 'krafitt.theme';
export const DEFAULT_THEME: Theme = 'dark';

/** The page's own background in each theme (`--bg` in globals.css), for the
    browser and the installed app to paint their bars with: Android's status
    bar, Safari's tab bar. The manifest's `theme_color` is the dark one, the
    default, for before any page has loaded. */
export const THEME_COLOR: Record<Theme, string> = {
    light: '#f7f8f6',
    dark: '#0c0e11',
};

export function isTheme(value: unknown): value is Theme {
    return THEMES.includes(value as Theme);
}
