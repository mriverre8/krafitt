'use client';

import { useT } from '@/i18n/use-t';
import { EMAIL_PATTERN } from '@/lib/constants';
import { normalEmail } from '@/lib/utils';
import type { FoundUser } from '@/lib/forms';
import type { RoutineKind } from '@/lib/progress';
import {
    cardClass,
    foundSearchFrameClass,
    ghostClass,
    labelClass,
    primaryClass,
    searchFoundClass,
    searchFrameClass,
    searchInputClass,
    searchSubmitClass,
} from '@/lib/ui';
import { Modal } from '@/components/modal/modal';
import { Avatar } from '@/components/ui/avatar';
import { FormError } from '@/components/ui/form-error';
import { toast } from '@/store/toast';
import { CircleCheck, Search, Send } from 'lucide-react';
import { unstable_rethrow } from 'next/navigation';
import { useState, useTransition } from 'react';

export type SendRoutineModalProps = {
    find: (email: string) => Promise<{ found?: FoundUser; error?: string }>;
    send: (
        userId: string,
        addMe: boolean
    ) => Promise<{ error?: string } | void>;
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
    const [email, setEmail] = useState('');
    const [found, setFound] = useState<{ email: string; user: FoundUser }>();
    const [addMe, setAddMe] = useState(false);
    const [error, setError] = useState<string>();
    const [pending, start] = useTransition();

    const matched = found !== undefined && normalEmail(email) === found.email;

    return (
        <Modal
            title={t(`${kind}.send`)}
            onClose={onClose}
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    const asked = normalEmail(email);
                    start(async () => {
                        const answer = await find(asked);
                        start(() => {
                            setError(answer.error);
                            if (answer.found)
                                setFound({ email: asked, user: answer.found });
                        });
                    });
                }}
            >
                <label
                    htmlFor="send-email"
                    className={`${labelClass} mb-1 block`}
                >
                    {t('routine.sendLabel')}
                </label>
                <div
                    className={
                        matched ? foundSearchFrameClass : searchFrameClass
                    }
                >
                    <input
                        id="send-email"
                        type="email"
                        inputMode="email"
                        autoComplete="off"
                        pattern={EMAIL_PATTERN}
                        required
                        autoFocus
                        value={email}
                        onChange={(event) => {
                            setEmail(event.target.value);
                            setError(undefined);
                        }}
                        placeholder={t('members.emailPlaceholder')}
                        className={searchInputClass}
                    />
                    {matched ? (
                        <span className={searchFoundClass}>
                            <CircleCheck
                                size={18}
                                strokeWidth={2.5}
                                role="img"
                                aria-label={t('routine.sendFound')}
                            />
                        </span>
                    ) : (
                        <button
                            type="submit"
                            disabled={pending || !email.trim()}
                            aria-label={t('members.search')}
                            title={t('members.search')}
                            className={searchSubmitClass}
                        >
                            <Search
                                size={18}
                                strokeWidth={2.5}
                                aria-hidden
                            />
                        </button>
                    )}
                </div>
                <div className="mt-1.5 empty:hidden">
                    <FormError message={error} />
                </div>
                {matched && (
                    <div
                        className={`${cardClass} mt-2 flex items-center gap-3 p-2!`}
                    >
                        <Avatar
                            name={found.user.name}
                            src={found.user.image}
                            className="size-8 text-sm"
                        />
                        <div className="min-w-0 flex-1">
                            <span className="display block truncate text-xl">
                                {found.user.name}
                            </span>
                            <span className="text-muted block truncate text-sm font-medium">
                                @{found.user.username}
                            </span>
                        </div>
                    </div>
                )}
            </form>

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

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    onClick={onClose}
                    className={ghostClass}
                >
                    {t('common.cancel')}
                </button>
                <button
                    type="button"
                    disabled={!matched || pending}
                    onClick={() =>
                        start(async () => {
                            try {
                                const result = await send(
                                    found!.user.id,
                                    !workout && addMe
                                );
                                if (result?.error)
                                    return setError(result.error);
                            } catch (cause) {
                                unstable_rethrow(cause);
                                return setError(t('today.genericError'));
                            }
                            onClose();
                            toast(
                                t(
                                    workout
                                        ? 'toast.workoutSent'
                                        : 'toast.sent',
                                    {
                                        name: found!.user.name,
                                    }
                                )
                            );
                        })
                    }
                    className={`${primaryClass} flex items-center justify-center gap-2 py-2.5 text-sm`}
                >
                    <Send
                        size={14}
                        aria-hidden
                    />
                    {t(`${kind}.send`)}
                </button>
            </div>
        </Modal>
    );
}
