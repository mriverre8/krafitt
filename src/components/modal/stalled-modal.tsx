'use client';

import { useT } from '@/i18n/use-t';
import { PERIOD_WORDS, type Period } from '@/lib/period';
import { STALL_WEEKS, type StalledExercise } from '@/lib/stats';
import { cardLinkClass } from '@/lib/ui';
import { Modal } from '@/components/modal/modal';

export type StalledModalProps = {
    exercises: (StalledExercise & {
        name: string;
        /** Left out when the routine has a single day: there is no telling
            apart to do. */
        dayName?: string;
    })[];
    period: Period;
    onPick: (exercise: StalledExercise) => void;
    onClose: () => void;
};

export function StalledModal({
    exercises,
    period,
    onPick,
    onClose,
}: StalledModalProps) {
    const t = useT();
    const words = PERIOD_WORDS[period];

    return (
        <Modal
            title={t('progress.stats.stalledCount')}
            onClose={onClose}
        >
            <p className="text-muted text-base">
                {t(words.stalledCount, { n: STALL_WEEKS })}
            </p>
            <ul className="space-y-2">
                {exercises.map((exercise) => (
                    <li key={`${exercise.day}-${exercise.exercise}`}>
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onPick(exercise);
                            }}
                            className={`${cardLinkClass} block w-full text-left`}
                        >
                            <span className="text-ink block font-semibold wrap-anywhere">
                                {exercise.name}
                            </span>
                            {exercise.dayName && (
                                <span className="text-muted block text-sm wrap-anywhere">
                                    {exercise.dayName}
                                </span>
                            )}
                            <span className="text-muted mt-1 block text-xs">
                                {t(words.stalled, { n: exercise.count })}
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </Modal>
    );
}
