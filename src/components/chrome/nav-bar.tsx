'use client';

import { useT } from '@/i18n/use-t';
import type { Theme } from '@/lib/theme';
import { iconButtonClass } from '@/lib/ui';
import { showModal } from '@/store/modal';
import { CalendarDays, ClipboardList, Settings, Zap } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Wordmark } from '@/components/ui/wordmark';
import { UserMenu } from '@/components/chrome/user-menu';

/** A page you can be on. The one you are on wears the highlighter, the way a
    day is marked in the logbook; the rest are muted until pointed at. */
const linkClass = (active: boolean) =>
    'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-display text-sm font-semibold ' +
    'transition-colors ' +
    (active
        ? 'bg-mark text-on-mark'
        : 'text-muted hover:bg-surface2 hover:text-ink');

export function NavBar({
    userId,
    userName,
    username,
    userImage,
    theme,
}: {
    userId: string | null;
    userName: string | null;
    username?: string | null;
    userImage: string | null;
    theme: Theme;
}) {
    const t = useT();
    const signedIn = userId !== null && userName !== null;
    const pathname = usePathname();

    return (
        <nav className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
            <Link
                href="/"
                aria-label="Krafitt"
                className="text-ink"
            >
                <Wordmark className="text-[1.75rem]" />
            </Link>

            <div className="flex items-center gap-3">
                {signedIn && (
                    <div className="hidden items-center gap-1 md:flex">
                        <Link
                            href="/"
                            aria-current={pathname === '/' ? 'page' : undefined}
                            className={linkClass(pathname === '/')}
                        >
                            <CalendarDays
                                size={14}
                                aria-hidden
                            />
                            {t('nav.today')}
                        </Link>
                        <Link
                            href="/workouts"
                            aria-current={
                                pathname.startsWith('/workouts')
                                    ? 'page'
                                    : undefined
                            }
                            className={linkClass(
                                pathname.startsWith('/workouts')
                            )}
                        >
                            <Zap
                                size={14}
                                aria-hidden
                            />
                            {t('nav.workouts')}
                        </Link>
                        <Link
                            href="/routines"
                            aria-current={
                                pathname.startsWith('/routines')
                                    ? 'page'
                                    : undefined
                            }
                            className={linkClass(
                                pathname.startsWith('/routines')
                            )}
                        >
                            <ClipboardList
                                size={14}
                                aria-hidden
                            />
                            {t('nav.routines')}
                        </Link>
                    </div>
                )}

                {signedIn ? (
                    <UserMenu
                        id={userId}
                        name={userName}
                        username={username ?? ''}
                        image={userImage}
                        theme={theme}
                    />
                ) : (
                    <button
                        type="button"
                        onClick={() => showModal('settings', { theme })}
                        aria-label={t('nav.settings')}
                        className={iconButtonClass}
                    >
                        <Settings
                            size={16}
                            aria-hidden
                        />
                    </button>
                )}
            </div>
        </nav>
    );
}
