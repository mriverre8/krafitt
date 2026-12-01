'use client';

import { useT } from '@/i18n/use-t';
import { routineStatus, type Duration } from '@/lib/progress';
import { cardLinkClass } from '@/lib/ui';
import Link from 'next/link';
import { ProgressLadder } from '@/components/ui/progress-ladder';
import { StatusBadge } from '@/components/ui/status-badge';

export type RoutineCardProps = {
    id: string;
    name: string;
    durationWeeks: Duration;
    workoutCount: number;
    cursor: number;
    isActive: boolean;
    finished: boolean;
    canActivate: boolean;
};

export function RoutineCard(props: RoutineCardProps) {
    const t = useT();
    const total =
        props.durationWeeks === null
            ? null
            : props.workoutCount * props.durationWeeks;
    const done = total === null ? props.cursor : Math.min(props.cursor, total);
    const progress =
        total === null
            ? t('routines.progressOpen', { done })
            : t('routines.progress', { done, total });

    const status = routineStatus(props);
    const training = status === 'active';

    return (
        <Link
            href={`/routines/${props.id}`}
            className={`${cardLinkClass} block ${
                training ? 'border-ink!' : ''
            }`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="display truncate text-3xl">{props.name}</p>
                    <p className="text-muted mt-1 text-sm">
                        {props.durationWeeks === null
                            ? t('routines.metaOpen', {
                                  days: props.workoutCount,
                              })
                            : t('routines.meta', {
                                  weeks: props.durationWeeks,
                                  days: props.workoutCount,
                              })}
                    </p>
                </div>

                <StatusBadge
                    status={status}
                    kind="routine"
                />
            </div>

            <div className="mt-5 space-y-2">
                {total !== null && (
                    <ProgressLadder
                        done={done}
                        total={total}
                        label={progress}
                        active={training}
                    />
                )}
                <p className="figure text-muted text-sm">{progress}</p>
            </div>
        </Link>
    );
}
