'use client';

import { useT } from '@/i18n/use-t';
import type { FoundUser } from '@/lib/forms';
import type { RoutineKind } from '@/lib/progress';
import { Modal } from '@/components/modal/modal';
import { PeoplePicker } from '@/components/routine/people-picker';
import { toast } from '@/store/toast';
import { Send } from 'lucide-react';
import { useState } from 'react';

export type SendRoutineModalProps = {
    find: (
        username: string
    ) => Promise<{ found?: FoundUser[]; error?: string }>;
    send: (
        userIds: string[],
        addMe: boolean
    ) => Promise<{ error?: string; gone?: string[] } | void>;
    /** A workout has no people, so there is no joining its copy to offer. */
    kind?: RoutineKind;
    onClose: () => void;
};

export function SendRoutineModal({
    find,
    send,
    kind = 'routine',
    onClose,
}: SendRoutineModalProps) {
    const t = useT();
    const workout = kind === 'workout';
    const [addMe, setAddMe] = useState(false);

    return (
        <Modal
            title={t(`${kind}.send`)}
            onClose={onClose}
        >
            <PeoplePicker
                find={find}
                submit={(userIds) => send(userIds, !workout && addMe)}
                onDone={(people) => {
                    onClose();
                    toast(
                        people.length === 1
                            ? t(workout ? 'toast.workoutSent' : 'toast.sent', {
                                  name: people[0].name,
                              })
                            : t(
                                  workout
                                      ? 'toast.workoutSentMany'
                                      : 'toast.sentMany',
                                  { count: people.length }
                              )
                    );
                }}
                onCancel={onClose}
                label={t('routine.sendLabel')}
                listLabel="routine.sendTo"
                submitLabel={
                    <>
                        <Send
                            size={14}
                            aria-hidden
                        />
                        {t(`${kind}.send`)}
                    </>
                }
                autoFocus
            >
                {!workout && (
                    <label className="flex items-center gap-2 text-sm font-semibold">
                        <input
                            type="checkbox"
                            checked={addMe}
                            onChange={(event) => setAddMe(event.target.checked)}
                            className="accent-accent size-4"
                        />
                        {t('routine.sendAddMe')}
                    </label>
                )}
            </PeoplePicker>
        </Modal>
    );
}
