'use client';

import { useT } from '@/i18n/use-t';
import type { DayStatus } from '@/lib/progress';
import { badgeClass, cardLinkClass } from '@/lib/ui';
import { Modal } from '@/components/modal/modal';

export type PickDayModalProps = {
    /** Every day of this week with sets, the one on screen among them. */
    days: { id: string; name: string; index: number; status: DayStatus }[];
    current: string;
    onPick: (workoutId: string) => void;
    onClose: () => void;
};

export function PickDayModal({
    days,
    current,
    onPick,
    onClose,
}: PickDayModalProps) {
    const t = useT();

    return (
        <Modal
            title={t('today.changeDay')}
            onClose={onClose}
        >
            <p className="text-muted text-base">{t('today.changeDayBody')}</p>
            <ul className="space-y-2">
                {days.map((day) => (
                    <li key={day.id}>
                        <button
                            type="button"
                            aria-current={day.id === current || undefined}
                            // The day on screen is already the one shown, and
                            // one done in full is there to be seen, not picked.
                            disabled={
                                day.id === current || day.status === 'done'
                            }
                            onClick={() => {
                                onClose();
                                onPick(day.id);
                            }}
                            className={`${cardLinkClass} aria-current:border-ink flex w-full items-center justify-between gap-3 text-left disabled:pointer-events-none`}
                        >
                            <span className="flex min-w-0 items-center gap-3">
                                <span
                                    aria-hidden
                                    className="figure border-line text-muted grid h-7 w-7 shrink-0 place-items-center rounded-md border text-sm leading-none"
                                >
                                    {day.index + 1}
                                </span>
                                <span className="text-ink truncate font-semibold">
                                    {day.name}
                                </span>
                            </span>
                            <DayBadge
                                current={day.id === current}
                                status={day.status}
                            />
                        </button>
                    </li>
                ))}
            </ul>
        </Modal>
    );
}

/** What a day of the list says about itself: on screen, done, or left
    incomplete. A day still to come says nothing. */
function DayBadge({
    current,
    status,
}: {
    current: boolean;
    status: DayStatus;
}) {
    const t = useT();
    if (current)
        return (
            <span className={`${badgeClass} bg-mark text-on-mark`}>
                {t('today.changeDayCurrent')}
            </span>
        );
    if (status === 'done')
        return (
            <span
                className={`${badgeClass} border-done-ink text-done-ink shrink-0 border`}
            >
                {t('today.changeDayDone')}
            </span>
        );
    if (status === 'incomplete')
        return (
            <span
                className={`${badgeClass} border-line text-muted shrink-0 border border-dashed`}
            >
                {t('today.changeDayIncomplete')}
            </span>
        );
    return null;
}
