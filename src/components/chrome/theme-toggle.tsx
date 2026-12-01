'use client';

import { useT } from '@/i18n/use-t';
import { setPreferenceCookie } from '@/lib/cookies';
import { THEME_COLOR, THEME_COOKIE, type Theme } from '@/lib/theme';
import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';

export function ThemeToggle({ theme }: { theme: Theme }) {
    const t = useT();
    const [current, setCurrent] = useState<Theme>(() =>
        typeof document === 'undefined'
            ? theme
            : document.documentElement.classList.contains('dark')
              ? 'dark'
              : 'light'
    );
    const dark = current === 'dark';

    function toggle() {
        const next: Theme = dark ? 'light' : 'dark';
        document.documentElement.classList.toggle('dark', next === 'dark');
        // The browser's bars follow at once, not on the next page load.
        document
            .querySelector('meta[name="theme-color"]')
            ?.setAttribute('content', THEME_COLOR[next]);
        setPreferenceCookie(THEME_COOKIE, next);
        setCurrent(next);
    }

    return (
        <button
            type="button"
            role="switch"
            aria-checked={dark}
            onClick={toggle}
            aria-label={t('nav.theme')}
            className="border-line bg-surface2 hover:border-accent relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors"
        >
            <span
                className={`bg-mark text-on-mark flex h-5 w-5 items-center justify-center rounded-full transition-transform ${
                    dark ? 'translate-x-6' : 'translate-x-0.5'
                }`}
            >
                {dark ? (
                    <Sun
                        size={12}
                        aria-hidden
                    />
                ) : (
                    <Moon
                        size={12}
                        aria-hidden
                    />
                )}
            </span>
        </button>
    );
}
