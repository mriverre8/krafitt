import { BackButton } from '@/components/ui/back-button';
import { RoutineProgress } from '@/components/history/routine-progress';
import { ExportButton } from '@/components/routine/export-button';
import { getT } from '@/i18n/server';
import { currentUser } from '@/lib/auth';
import { currentWeek, sectionOf, toKind, workoutRuns } from '@/lib/progress';
import { isMember, routineHistory } from '@/lib/queries';
import { averageMinutes, routineStats } from '@/lib/stats';
import { secondaryActionClass } from '@/lib/ui';
import { notFound, redirect } from 'next/navigation';

export default async function RoutineProgressPage({
    params,
    searchParams,
}: PageProps<'/progress/[id]'>) {
    const [{ id }, query] = await Promise.all([params, searchParams]);
    const user = await currentUser();
    if (!user) redirect('/');

    const [history, t] = await Promise.all([routineHistory(id), getT()]);
    if (!history) notFound();

    if (history.routine.creatorId !== user.id && !(await isMember(id, user.id)))
        notFound();

    const { routine, byDay, timings } = history;
    const currentDay = Number(query.currentDay);
    const initialDay =
        Number.isInteger(currentDay) && currentDay > 0 ? currentDay : 0;

    // A workout is read by the times it was done, not by weeks, and it does
    // not export.
    const workout = toKind(routine.kind) === 'workout';
    const days = routine.workouts.map((day) => ({
        id: day.id,
        name: day.name,
        // Never logged: kept out of the table and of what the day was due.
        exercises: day.exercises.filter((exercise) => !exercise.preview),
        weeks: byDay[day.id] ?? {},
        // A workout is a single day: the summary already times it.
        minutes: workout
            ? null
            : averageMinutes(timings.filter((s) => s.workoutId === day.id)),
    }));
    const week = currentWeek(routine.cursor, days.length);

    return (
        <div className="space-y-6">
            <header>
                <BackButton
                    fallback={`${sectionOf(routine.kind)}/${routine.id}`}
                />
                <h1 className="mt-5">
                    <span className="display block text-6xl">
                        {t('progress.title')}
                    </span>
                    <span className="text-muted mt-2 block text-sm font-medium">
                        {routine.name}
                    </span>
                </h1>
            </header>

            {routine.workouts.length === 0 ? (
                <p className="border-line text-muted rounded-md border border-dashed p-6 text-center text-sm">
                    {t('routine.noWorkouts')}
                </p>
            ) : (
                <RoutineProgress
                    stats={routineStats(days, timings, routine.cursor)}
                    week={
                        workout
                            ? routine.cursor
                            : routine.durationWeeks
                              ? Math.min(week, routine.durationWeeks)
                              : week
                    }
                    days={days}
                    durationWeeks={routine.durationWeeks}
                    cursor={routine.cursor}
                    picked={routine.workouts.findIndex(
                        (w) => w.id === routine.pickedWorkoutId
                    )}
                    initialDay={initialDay}
                    weeks={workout ? workoutRuns(routine.cursor) : undefined}
                    period={workout ? 'run' : 'week'}
                    canLog={routine.creatorId === user.id}
                >
                    {!workout && (
                        <ExportButton
                            href={`/progress/${routine.id}/export`}
                            className={secondaryActionClass}
                        />
                    )}
                </RoutineProgress>
            )}
        </div>
    );
}
