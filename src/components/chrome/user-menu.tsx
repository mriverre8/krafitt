'use client';

import { useT } from '@/i18n/use-t';
import { authClient } from '@/lib/auth-client';
import type { Theme } from '@/lib/theme';
import {
    CalendarDays,
    ClipboardList,
    LogOut,
    Settings,
    User,
    Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/ui/avatar';
import { Dropdown } from '@/components/ui/dropdown';
import { menuItemClass as itemClass } from '@/lib/ui';
import { showModal } from '@/store/modal';

export function UserMenu({
    id,
    name,
    username,
    image,
    theme,
}: {
    id: string;
    name: string;
    username?: string;
    image: string | null;
    theme: Theme;
}) {
    const t = useT();
    const router = useRouter();

    return (
        <Dropdown
            label={t('nav.menu')}
            icon={
                <span className="flex items-center gap-1.5">
                    {image ? (
                        <Avatar
                            name={name}
                            src={image}
                            className="size-5"
                        />
                    ) : (
                        <User
                            size={16}
                            aria-hidden
                        />
                    )}
                    <span className="max-w-32 truncate text-sm font-semibold">
                        {name}
                    </span>
                </span>
            }
        >
            {(close) => (
                <>
                    <Link
                        href="/"
                        onClick={close}
                        className={`${itemClass} standalone:hidden md:hidden`}
                    >
                        <CalendarDays
                            size={14}
                            aria-hidden
                        />
                        {t('nav.today')}
                    </Link>
                    <Link
                        href="/workouts"
                        onClick={close}
                        className={`${itemClass} standalone:hidden md:hidden`}
                    >
                        <Zap
                            size={14}
                            aria-hidden
                        />
                        {t('nav.workouts')}
                    </Link>
                    <Link
                        href="/routines"
                        onClick={close}
                        className={`${itemClass} standalone:hidden md:hidden`}
                    >
                        <ClipboardList
                            size={14}
                            aria-hidden
                        />
                        {t('nav.routines')}
                    </Link>
                    <Link
                        href={`/profile/${id}`}
                        onClick={close}
                        className={`${itemClass} standalone:max-md:hidden`}
                    >
                        <User
                            size={14}
                            aria-hidden
                        />
                        {t('nav.profile')}
                    </Link>

                    <button
                        type="button"
                        onClick={() => {
                            close();
                            showModal('settings', {
                                theme,
                                userName: name,
                                username: username ?? '',
                                userImage: image,
                            });
                        }}
                        className={itemClass}
                    >
                        <Settings
                            size={14}
                            aria-hidden
                        />
                        {t('nav.settings')}
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            close();
                            showModal('confirm', {
                                title: t('nav.signOut'),
                                message: t('nav.signOutConfirm'),
                                confirmLabel: t('nav.signOut'),
                                onConfirm: async () => {
                                    await authClient.signOut();
                                    router.refresh();
                                },
                            });
                        }}
                        className={itemClass}
                    >
                        <LogOut
                            size={14}
                            aria-hidden
                        />
                        {t('nav.signOut')}
                    </button>
                </>
            )}
        </Dropdown>
    );
}
