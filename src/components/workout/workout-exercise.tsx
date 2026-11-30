'use client';

import { useT } from '@/i18n/use-t';
import type { SavedExercise } from '@/lib/forms';
import type { Effort, PreviousValue, SetValue } from '@/lib/progress';
import { formatReps } from '@/lib/reps';
import { setFullLabel, setName, setPlaces, setShortLabel } from '@/lib/sets';
import { cardClass } from '@/lib/ui';
import { SetRow } from '@/components/workout/set-row';

export type ExerciseView = SavedExercise;

export function WorkoutExercise({
    exercise,
    logs,
    previous,
    isSetEnabled,
    live,
    onSaveSet,
}: {
    exercise: ExerciseView;
    logs: Record<number, SetValue | undefined>;
    previous: Record<number, PreviousValue | undefined>;
    isSetEnabled: (setIndex: number) => boolean;
    /** Which of its sets is the day's next one, if any. */
    live?: number;
    onSaveSet: (
        setIndex: number,
        weight: number,
        reps: number,
        effort: Effort
    ) => void;
}) {
    const t = useT();
    const places = setPlaces(exercise.sets);

    return (
        <section className={cardClass}>
            <h2 className="display text-3xl">{exercise.name}</h2>

            <div className="divide-line mt-3 divide-y">
                {exercise.sets.map((set, setIndex) => {
                    const place = places[setIndex];
                    const sub = place.kind !== 'normal';
                    return (
                        <div
                            key={setIndex}
                            className="space-y-1.5 py-3 last:pb-0"
                        >
                            <p className="text-muted text-xs md:text-sm">
                                <span className="eyebrow text-ink">
                                    {`${
                                        sub
                                            ? setFullLabel(set, t)
                                            : set.technique?.trim() ||
                                              t('today.set', {
                                                  n: setName(place),
                                              })
                                    } · `}
                                </span>
                                {formatReps(set, t)}
                            </p>
                            <SetRow
                                setIndex={setIndex}
                                label={setShortLabel(place)}
                                name={setName(place)}
                                sub={sub}
                                repMode={set.repMode}
                                enabled={isSetEnabled(setIndex)}
                                live={live === setIndex}
                                saved={logs[setIndex]}
                                previous={previous[setIndex]}
                                onSave={(weight, reps, effort) =>
                                    onSaveSet(setIndex, weight, reps, effort)
                                }
                            />
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
