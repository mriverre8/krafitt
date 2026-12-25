'use client';

import { useT } from '@/i18n/use-t';
import { sectionOf, type Duration, type RoutineKind } from '@/lib/progress';
import { badgeClass, cardLinkClass } from '@/lib/ui';
import { ClipboardList, Zap } from 'lucide-react';
import Link from 'next/link';

/** A public plan as a profile shows it, the same to its owner as to anyone
    else: what it is, and nothing of how the training is going. Its kind wears
    the icon that section has in the navigation. */
export function PlanCard({
    id,
    name,
    kind,
    durationWeeks,
    days,
    exercises,
}: {
    id: string;
    name: string;
    kind: RoutineKind;
    /** A routine is measured in weeks and days, a workout in exercises. */
    durationWeeks: Duration;
    days: number;
    exercises: number;
}) {
    const t = useT();
    const Icon = kind === 'workout' ? Zap : ClipboardList;
    const meta =
        kind === 'workout'
            ? t('workouts.exercises', { exercises })
            : durationWeeks === null
              ? t('routines.metaOpen', { days })
              : t('routines.meta', { weeks: durationWeeks, days });

    return (
        <Link
            href={`${sectionOf(kind)}/${id}`}
            className={`${cardLinkClass} flex items-start justify-between gap-3`}
        >
            <div className="min-w-0">
                <p className="display truncate text-3xl">{name}</p>
                <p className="text-muted mt-1 text-sm">{meta}</p>
            </div>
            <span
                className={`${badgeClass} border-line text-muted shrink-0 border`}
            >
                <Icon
                    size={13}
                    aria-hidden
                />
                {t(`profile.kind.${kind}`)}
            </span>
        </Link>
    );
}
