'use client';

import { skipDay } from '@/app/actions';
import { useT } from '@/i18n/use-t';
import { Flag, X } from 'lucide-react';
import { ActionButton } from '@/components/ui/action-button';

/**
 * Ending the time a workout is under way, wherever it is shown: on the home
 * screen and on the workout's own page. With nothing logged it is called off
 * rather than counted (see `skipDay`), and says so; half done, it asks first,
 * since the blanks stay blank. Done in full, it simply ends.
 */
export function FinishWorkoutButton({
    routineId,
    done,
    total,
    className,
}: {
    routineId: string;
    /** Sets of this time logged so far, of how many there are. */
    done: number;
    total: number;
    className?: string;
}) {
    const t = useT();
    const complete = total > 0 && done === total;
    const cancels = done === 0;
    const label = t(cancels ? 'today.cancel' : 'today.finish');

    return (
        <ActionButton
            action={() => skipDay(routineId)}
            confirm={
                complete
                    ? undefined
                    : cancels
                      ? {
                            title: label,
                            message: t('today.cancelConfirm'),
                            confirmLabel: label,
                            dismissLabel: t('today.keepTraining'),
                        }
                      : {
                            title: label,
                            message: t('today.finishConfirm'),
                            confirmLabel: t('today.finishAnyway'),
                        }
            }
            success={t(
                cancels ? 'toast.workoutCancelled' : 'toast.workoutFinished'
            )}
            className={className}
        >
            {cancels ? (
                <X
                    size={14}
                    aria-hidden
                />
            ) : (
                <Flag
                    size={14}
                    aria-hidden
                />
            )}
            {label}
        </ActionButton>
    );
}
