'use client';

import { useT } from '@/i18n/use-t';
import { RECIPIENTS_MAX } from '@/lib/constants';
import { normalUsername } from '@/lib/utils';
import type { FoundUser } from '@/lib/forms';
import type { RoutineKind } from '@/lib/progress';
import {
    cardLinkClass,
    ghostClass,
    labelClass,
    primaryClass,
    searchFrameClass,
    searchInputClass,
    searchSubmitClass,
} from '@/lib/ui';
import { Modal } from '@/components/modal/modal';
import { Avatar } from '@/components/ui/avatar';
import { FormError } from '@/components/ui/form-error';
import { toast } from '@/store/toast';
import { Search, Send, X } from 'lucide-react';
import { unstable_rethrow } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';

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
    const [username, setUsername] = useState('');
    const [found, setFound] = useState<{
        username: string;
        users: FoundUser[];
    }>();
    const [recipients, setRecipients] = useState<FoundUser[]>([]);
    const [addMe, setAddMe] = useState(false);
    const [error, setError] = useState<string>();
    const [pending, start] = useTransition();
    const field = useRef<HTMLInputElement>(null);

    /** Moving someone on or off the list takes the pressed button away, and the
        focus with it. Only from the keyboard (`detail` 0): on a phone it would
        raise the keyboard over the list on every tap. */
    const pick = (event: React.MouseEvent, picked: FoundUser[]) => {
        setRecipients(picked);
        if (event.detail === 0) field.current?.focus();
    };

    const answered =
        found !== undefined && normalUsername(username) === found.username;
    // Whoever is already on the list below is not offered again.
    const matches = answered
        ? found.users.filter(
              (user) => !recipients.some((picked) => picked.id === user.id)
          )
        : [];

    return (
        <Modal
            title={t(`${kind}.send`)}
            onClose={onClose}
        >
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    // Enter on the list it is already showing.
                    if (answered) return;
                    const asked = normalUsername(username);
                    start(async () => {
                        const answer = await find(asked);
                        start(() => {
                            setError(answer.error);
                            if (answer.found)
                                setFound({
                                    username: asked,
                                    users: answer.found,
                                });
                        });
                    });
                }}
            >
                <label
                    htmlFor="send-username"
                    className={`${labelClass} mb-1 block`}
                >
                    {t('routine.sendLabel')}
                </label>
                <div className={searchFrameClass}>
                    <input
                        ref={field}
                        id="send-username"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        autoFocus
                        value={username}
                        onChange={(event) => {
                            setUsername(event.target.value);
                            setError(undefined);
                        }}
                        placeholder={t('members.searchPlaceholder')}
                        className={searchInputClass}
                    />
                    <button
                        type="submit"
                        disabled={pending || !username.trim()}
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
                </div>
                <div className="mt-1.5 empty:hidden">
                    <FormError message={error} />
                </div>
                {matches.length > 0 && (
                    <ul
                        aria-label={t('routine.sendFound')}
                        className="mt-1 max-h-64 space-y-2 overflow-y-auto pt-1"
                    >
                        {matches.map((user) => (
                            <li key={user.id}>
                                <button
                                    type="button"
                                    disabled={
                                        pending ||
                                        recipients.length >= RECIPIENTS_MAX
                                    }
                                    onClick={(event) =>
                                        pick(event, [...recipients, user])
                                    }
                                    className={`${cardLinkClass} flex w-full items-center gap-3 p-2! text-left disabled:opacity-40`}
                                >
                                    <Avatar
                                        name={user.name}
                                        src={user.image}
                                        className="size-8 text-sm"
                                    />
                                    <span className="min-w-0 flex-1">
                                        <span className="display block truncate text-xl">
                                            {user.name}
                                        </span>
                                        <span className="text-muted block truncate text-sm font-medium">
                                            @{user.username}
                                        </span>
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </form>

            {recipients.length > 0 && (
                <div>
                    <p
                        id="send-recipients"
                        role="status"
                        className={`${labelClass} mb-1.5`}
                    >
                        {t('routine.sendTo', {
                            count: recipients.length,
                            max: RECIPIENTS_MAX,
                        })}
                    </p>
                    <ul
                        aria-labelledby="send-recipients"
                        className="flex flex-wrap gap-2"
                    >
                        {recipients.map((user) => (
                            <li
                                key={user.id}
                                className="max-w-full"
                            >
                                <button
                                    type="button"
                                    disabled={pending}
                                    onClick={(event) =>
                                        pick(
                                            event,
                                            recipients.filter(
                                                (picked) =>
                                                    picked.id !== user.id
                                            )
                                        )
                                    }
                                    aria-label={t('members.remove', {
                                        name: `@${user.username}`,
                                    })}
                                    className="border-line bg-surface2 hover:border-danger hover:text-danger flex min-h-11 max-w-full items-center gap-2 rounded-md border px-2 text-sm font-medium transition-colors md:min-h-9"
                                >
                                    <Avatar
                                        name={user.name}
                                        src={user.image}
                                        className="size-6 text-xs"
                                    />
                                    <span className="truncate">
                                        @{user.username}
                                    </span>
                                    <X
                                        size={14}
                                        aria-hidden
                                        className="shrink-0"
                                    />
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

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
                    disabled={recipients.length === 0 || pending}
                    onClick={() =>
                        start(async () => {
                            try {
                                const result = await send(
                                    recipients.map((user) => user.id),
                                    !workout && addMe
                                );
                                if (result?.error) {
                                    const { error, gone = [] } = result;
                                    const there = (user: FoundUser) =>
                                        !gone.includes(user.id);
                                    setRecipients(recipients.filter(there));
                                    // Off the results too, or they would be
                                    // offered again.
                                    setFound(
                                        found && {
                                            ...found,
                                            users: found.users.filter(there),
                                        }
                                    );
                                    return setError(error);
                                }
                            } catch (cause) {
                                unstable_rethrow(cause);
                                return setError(t('today.genericError'));
                            }
                            onClose();
                            toast(
                                recipients.length === 1
                                    ? t(
                                          workout
                                              ? 'toast.workoutSent'
                                              : 'toast.sent',
                                          { name: recipients[0].name }
                                      )
                                    : t(
                                          workout
                                              ? 'toast.workoutSentMany'
                                              : 'toast.sentMany',
                                          { count: recipients.length }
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
