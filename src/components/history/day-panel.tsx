'use client';

import { useT } from '@/i18n/use-t';
import type { Period } from '@/lib/period';
import { setSlots } from '@/lib/history';
import type { Logs, WeekState } from '@/lib/progress';
import { formatReps } from '@/lib/reps';
import { setName, setPlaces } from '@/lib/sets';
import { showModal } from '@/store/modal';
import { useState } from 'react';
import { ExerciseStats } from '@/components/history/exercise-stats';
import { HistoryExercise } from '@/components/history/history-exercise';
import type { ExerciseView } from '@/components/workout/workout-exercise';

export type HistoryDay = {
    id: string;
    name: string;
    exercises: ExerciseView[];
    weeks: Record<number, Logs>;
    /** Average length of its sessions; left out when there is none to time. */
    minutes?: number | null;
};

export type WeekRow = {
    week: number;
    state: WeekState;
    logs: Logs;
    editable?: boolean;
};

export function DayPanel({
    day,
    rows,
    id,
    labelledBy,
    hidden,
    initialExercise = 0,
    period = 'week',
    canLog = false,
}: {
    day: HistoryDay;
    rows: WeekRow[];
    id: string;
    labelledBy: string;
    hidden: boolean;
    /** The exercise to open on, counted from 0. */
    initialExercise?: number;
    period?: Period;
    /** Whoever trains the routine may fill in the sets left blank. */
    canLog?: boolean;
}) {
    const t = useT();
    const [selected, setSelected] = useState(initialExercise);
    const position = Math.min(selected, Math.max(day.exercises.length - 1, 0));
    const exercise = day.exercises[position];

    function logPast(week: number, setIndex: number) {
        const set = exercise.sets[setIndex];
        const place = setPlaces(exercise.sets)[setIndex];
        // The last week before this one that set was logged in: the guide the
        // home screen gives too.
        const before = Object.keys(day.weeks)
            .map(Number)
            .filter((w) => w < week)
            .sort((a, b) => b - a)
            .find((w) => day.weeks[w][exercise.id]?.[setIndex]);
        const value =
            before === undefined
                ? undefined
                : day.weeks[before][exercise.id]?.[setIndex];
        showModal('logSet', {
            workoutId: day.id,
            week,
            exerciseId: exercise.id,
            exerciseName: exercise.name,
            slot: setSlots(exercise.sets)[setIndex],
            name: setName(place),
            repMode: set.repMode,
            target: formatReps(set, t),
            saved: day.weeks[week]?.[exercise.id]?.[setIndex],
            previous:
                value && before !== undefined
                    ? { ...value, week: before }
                    : undefined,
            period,
        });
    }

    return (
        <div
            role="tabpanel"
            id={id}
            aria-labelledby={labelledBy}
            hidden={hidden}
            className="space-y-4"
        >
            <div>
                <h2 className="display min-w-0 text-4xl">{day.name}</h2>
                {day.minutes != null && (
                    <p className="text-muted mt-2 text-sm font-medium">
                        {t('progress.dayDuration', { n: day.minutes })}
                    </p>
                )}
            </div>

            {!exercise ? (
                <p className="border-line text-muted rounded-md border border-dashed p-6 text-center text-sm">
                    {t('today.noExercises')}
                </p>
            ) : (
                <>
                    <p className="text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                        <span className="text-done-ink font-semibold">
                            {t('progress.up')}
                        </span>
                        <span className="text-danger font-semibold">
                            {t('progress.down')}
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span
                                aria-hidden
                                className="figure text-muted text-base"
                            >
                                —
                            </span>
                            {t('progress.missed')}
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span
                                aria-hidden
                                className="figure text-line text-base"
                            >
                                ·
                            </span>
                            {t('progress.upcoming')}
                        </span>
                    </p>

                    <HistoryExercise
                        exercise={exercise}
                        rows={rows.map((row) => ({
                            week: row.week,
                            state: row.state,
                            editable: row.editable,
                            sets: row.logs[exercise.id] ?? {},
                        }))}
                        position={position}
                        total={day.exercises.length}
                        onSelect={setSelected}
                        period={period}
                        onLog={canLog ? logPast : undefined}
                    />

                    <ExerciseStats
                        exercise={exercise}
                        weeks={day.weeks}
                        period={period}
                    />
                </>
            )}
        </div>
    );
}
