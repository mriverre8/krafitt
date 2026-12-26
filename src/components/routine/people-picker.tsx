'use client';

import { Avatar } from '@/components/ui/avatar';
import { FormError } from '@/components/ui/form-error';
import { useT } from '@/i18n/use-t';
import { RECIPIENTS_MAX } from '@/lib/constants';
import type { FoundMember } from '@/lib/forms';
import {
    badgeClass,
    cardClass,
    cardLinkClass,
    ghostClass,
    labelClass,
    primaryClass,
    searchFrameClass,
    searchInputClass,
    searchSubmitClass,
} from '@/lib/ui';
import { normalUsername } from '@/lib/utils';
import { Search, X } from 'lucide-react';
import { unstable_rethrow } from 'next/navigation';
import { useId, useRef, useState, useTransition, type ReactNode } from 'react';

/**
 * Searching for people, gathering them on a list across searches, and asking
 * something of all of them at once. Whoever has a `standing` is shown with it
 * and cannot be picked.
 */
export function PeoplePicker({
    find,
    submit,
    onDone,
    onCancel,
    label,
    listLabel,
    submitLabel,
    autoFocus,
    children,
}: {
    find: (
        username: string
    ) => Promise<{ found?: FoundMember[]; error?: string }>;
    /** `gone` are the ones to take off the list before trying again. */
    submit: (
        userIds: string[]
    ) => Promise<{ error?: string; gone?: string[] } | void>;
    onDone: (people: FoundMember[]) => void;
    onCancel?: () => void;
    label: string;
    listLabel: 'routine.sendTo' | 'members.addTo';
    submitLabel: ReactNode;
    autoFocus?: boolean;
    /** Whatever else is asked before submitting. */
    children?: ReactNode;
}) {
    const t = useT();
    const id = useId();
    const [username, setUsername] = useState('');
    const [found, setFound] = useState<{
        username: string;
        users: FoundMember[];
    }>();
    const [picked, setPicked] = useState<FoundMember[]>([]);
    const [error, setError] = useState<string>();
    const [pending, start] = useTransition();
    const field = useRef<HTMLInputElement>(null);

    /** Moving someone on or off the list takes the pressed button away, and
        submitting disables it, and the focus goes with it. Only from the
        keyboard (`detail` 0): on a phone it would raise the keyboard over the
        list on every tap. */
    const keepFocus = (event: React.MouseEvent) => {
        if (event.detail === 0) field.current?.focus();
    };

    // Whoever is already on the list below is not offered again.
    const matches =
        found && normalUsername(username) === found.username
            ? found.users.filter(
                  (user) => !picked.some((other) => other.id === user.id)
              )
            : [];

    return (
        <>
            <form
                onSubmit={(event) => {
                    event.preventDefault();
                    // The same again is a real question: whoever was pending
                    // may have been taken off the routine since.
                    const asked = normalUsername(username);
                    start(async () => {
                        let answer: Awaited<ReturnType<typeof find>>;
                        try {
                            answer = await find(asked);
                        } catch (cause) {
                            unstable_rethrow(cause);
                            answer = { error: t('today.genericError') };
                        }
                        start(() => {
                            // Not over a name typed while it was on its way.
                            const now = field.current?.value ?? '';
                            if (normalUsername(now) === asked)
                                setError(answer.error);
                            setFound(
                                answer.found && {
                                    username: asked,
                                    users: answer.found,
                                }
                            );
                        });
                    });
                }}
            >
                <label
                    htmlFor={`${id}-username`}
                    className={`${labelClass} mb-1 block`}
                >
                    {label}
                </label>
                <div className={searchFrameClass}>
                    <input
                        ref={field}
                        id={`${id}-username`}
                        type="text"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        autoFocus={autoFocus}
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
                        {matches.map((user) => {
                            const person = (
                                <>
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
                                </>
                            );
                            return (
                                <li key={user.id}>
                                    {user.standing ? (
                                        <div
                                            className={`${cardClass} flex items-center gap-3 p-2!`}
                                        >
                                            {person}
                                            <span
                                                className={`${badgeClass} border-line text-muted shrink-0 border`}
                                            >
                                                {t(
                                                    user.standing === 'member'
                                                        ? 'members.member'
                                                        : 'routines.pending'
                                                )}
                                            </span>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled={
                                                pending ||
                                                picked.length >= RECIPIENTS_MAX
                                            }
                                            onClick={(event) => {
                                                setPicked([...picked, user]);
                                                keepFocus(event);
                                            }}
                                            className={`${cardLinkClass} flex w-full items-center gap-3 p-2! text-left disabled:opacity-40`}
                                        >
                                            {person}
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </form>

            {picked.length > 0 && (
                <div>
                    <p
                        id={`${id}-picked`}
                        role="status"
                        className={`${labelClass} mb-1.5`}
                    >
                        {t(listLabel, {
                            count: picked.length,
                            max: RECIPIENTS_MAX,
                        })}
                    </p>
                    <ul
                        aria-labelledby={`${id}-picked`}
                        className="flex flex-wrap gap-2"
                    >
                        {picked.map((user) => (
                            <li
                                key={user.id}
                                className="max-w-full"
                            >
                                <button
                                    type="button"
                                    disabled={pending}
                                    onClick={(event) => {
                                        setPicked(
                                            picked.filter(
                                                (other) => other.id !== user.id
                                            )
                                        );
                                        keepFocus(event);
                                    }}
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

            {children}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        className={ghostClass}
                    >
                        {t('common.cancel')}
                    </button>
                )}
                <button
                    type="button"
                    disabled={picked.length === 0 || pending}
                    onClick={(event) => {
                        // Before it is disabled, so a refusal keeps it too.
                        keepFocus(event);
                        start(async () => {
                            try {
                                const result = await submit(
                                    picked.map((user) => user.id)
                                );
                                if (result?.error) {
                                    const { error, gone = [] } = result;
                                    const there = (user: FoundMember) =>
                                        !gone.includes(user.id);
                                    setPicked(picked.filter(there));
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
                            // Unless the next one is being typed already.
                            setUsername((now) => (now === username ? '' : now));
                            setFound(undefined);
                            setPicked([]);
                            setError(undefined);
                            onDone(picked);
                        });
                    }}
                    className={`${primaryClass} flex items-center justify-center gap-2 py-2.5 text-sm`}
                >
                    {submitLabel}
                </button>
            </div>
        </>
    );
}
