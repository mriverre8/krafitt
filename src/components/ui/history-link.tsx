'use client';

import { useT } from '@/i18n/use-t';
import { badgeClass } from '@/lib/ui';
import { History } from 'lucide-react';
import Link from 'next/link';

export function HistoryLink({
    routineId,
    name,
    day,
    className,
}: {
    routineId: string;
    name?: string;
    /** The day tab the history opens on, counted from 0. */
    day?: number;
    /** Given one, it is that button instead of the badge: the workout's own
        page stands it above the button that starts or ends the time. */
    className?: string;
}) {
    const t = useT();
    const query = day === undefined ? '' : `?currentDay=${day}`;

    return (
        <Link
            href={`/progress/${routineId}${query}`}
            aria-label={name ? t('progress.linkLabel', { name }) : undefined}
            className={
                className ??
                `${badgeClass} lift border-line text-muted hover:border-pulse hover:text-pulse shrink-0 border-2`
            }
        >
            <History
                size={className ? 18 : 13}
                aria-hidden
                className="shrink-0"
            />
            {t('progress.link')}
        </Link>
    );
}
