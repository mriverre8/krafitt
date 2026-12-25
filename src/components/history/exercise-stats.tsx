'use client';

import { useLocale, useT } from '@/i18n/use-t';
import type { Logs } from '@/lib/progress';
import { PERIOD_WORDS, type Period } from '@/lib/period';
import {
    exerciseStats,
    setTrend,
    STALL_WEEKS,
    type StatsExercise,
} from '@/lib/stats';
import { badgeClass, cardClass, labelClass } from '@/lib/ui';
import { SetChart } from '@/components/history/set-chart';

/** What the table above it adds up to: the best set, where the estimated max
    has gone since the first week, and the sets drawn week by week. */
export function ExerciseStats({
    exercise,
    weeks,
    period = 'week',
}: {
    exercise: StatsExercise & { name: string };
    /** Every logged week of the day, not only the ones the table draws. */
    weeks: Record<number, Logs>;
    period?: Period;
}) {
    const t = useT();
    const words = PERIOD_WORDS[period];
    const locale = useLocale();
    const stats = exerciseStats(exercise, weeks);
    const stalled = stats.stalled >= STALL_WEEKS;
    const trend = setTrend(exercise, weeks);
    if (!stats.best && !stalled && !trend) return null;

    const kilos = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const signed = new Intl.NumberFormat(locale, {
        style: 'percent',
        maximumFractionDigits: 1,
        signDisplay: 'exceptZero',
    });

    return (
        <section
            aria-label={t('progress.stats.exercise', { name: exercise.name })}
            className={`${cardClass} space-y-4`}
        >
            {stalled && (
                <p
                    className={`${badgeClass} bg-draft text-on-draft`}
                    title={t('progress.stats.stalledHint')}
                >
                    {t(words.stalled, { n: stats.stalled })}
                </p>
            )}

            {stats.best && (
                <dl className="grid grid-cols-2 gap-4">
                    <div>
                        <dt className={labelClass}>
                            {t('progress.stats.best')}
                        </dt>
                        <dd className="figure text-ink mt-1 text-2xl leading-none">
                            {stats.best.weight === 0
                                ? t('progress.bodyweight')
                                : kilos.format(stats.best.weight)}
                            ×{stats.best.reps}
                        </dd>
                        <dd className="text-muted mt-1 text-xs">
                            {t(words.label, { n: stats.best.week })}
                        </dd>
                    </div>
                    {stats.best.weight > 0 && (
                        <div>
                            <dt className={labelClass}>
                                {t('progress.stats.e1rm')}
                            </dt>
                            <dd className="figure text-ink mt-1 text-2xl leading-none">
                                {kilos.format(stats.best.e1rm)} kg
                            </dd>
                            {stats.change !== null && (
                                <dd
                                    className={`mt-1 text-xs font-semibold ${
                                        stats.change > 0
                                            ? 'text-done-ink'
                                            : stats.change < 0
                                              ? 'text-danger'
                                              : 'text-muted'
                                    }`}
                                >
                                    {t(words.sinceFirst, {
                                        change: signed.format(stats.change),
                                    })}
                                </dd>
                            )}
                        </div>
                    )}
                </dl>
            )}

            {trend && (
                <SetChart
                    exercise={exercise}
                    weeks={weeks}
                    trend={trend}
                    period={period}
                />
            )}
        </section>
    );
}
