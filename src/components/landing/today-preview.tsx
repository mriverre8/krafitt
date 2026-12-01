'use client';

import { useT } from '@/i18n/use-t';
import { isSetEnabled } from '@/lib/progress';
import { ProgressLadder } from '@/components/ui/progress-ladder';
import { WeekRail } from '@/components/ui/week-rail';
import { WorkoutExercise } from '@/components/workout/workout-exercise';
import {
    BENCH,
    LAST_TIME,
    LOGGED,
    todayExercise,
    WEEK,
    WEEKS,
} from '@/lib/landing';

export function TodayPreview() {
    const t = useT();

    const exercise = todayExercise(t);
    const done = Object.keys(LOGGED).length;
    const total = exercise.sets.length;
    const progress = t('today.progress', { done, total });
    const store = { [BENCH]: LOGGED };

    return (
        <div className="space-y-4">
            <header className="border-line bg-surface shadow-sheet space-y-4 rounded-lg border p-5">
                <p className="display text-ink text-[3.25rem] sm:text-6xl">
                    {t('landing.day1')}
                </p>
                <p className="text-muted -mt-2 flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium">
                        {t('landing.demoRoutine')}
                    </span>
                    <span className="figure text-ink shrink-0">
                        {t('today.week', { week: WEEK, total: WEEKS })}
                    </span>
                </p>
                <WeekRail
                    week={WEEK}
                    weeks={WEEKS}
                />
                <div className="border-line space-y-2 border-t pt-4">
                    <ProgressLadder
                        done={done}
                        total={total}
                        label={progress}
                        active
                    />
                    <p className="figure text-muted text-sm">{progress}</p>
                </div>
            </header>

            <div inert>
                <WorkoutExercise
                    exercise={exercise}
                    logs={LOGGED}
                    previous={LAST_TIME}
                    live={Object.keys(LOGGED).length}
                    isSetEnabled={(setIndex) =>
                        isSetEnabled([exercise], store, BENCH, setIndex)
                    }
                    onSaveSet={() => {}}
                />
            </div>
        </div>
    );
}
