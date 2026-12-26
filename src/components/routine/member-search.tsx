'use client';

import { findRoutineMember, inviteRoutineMember } from '@/app/actions';
import { ActionButton } from '@/components/ui/action-button';
import { Avatar } from '@/components/ui/avatar';
import { FormError } from '@/components/ui/form-error';
import { useT } from '@/i18n/use-t';
import { normalUsername } from '@/lib/utils';
import {
    badgeClass,
    cardClass,
    labelClass,
    primaryClass,
    searchFrameClass,
    searchInputClass,
    searchSubmitClass,
} from '@/lib/ui';
import { Search, UserPlus } from 'lucide-react';
import { useActionState, useRef, useState } from 'react';

export function MemberSearch({ routineId }: { routineId: string }) {
    const t = useT();
    const [state, formAction, pending] = useActionState(
        findRoutineMember.bind(null, routineId),
        {}
    );
    const [username, setUsername] = useState('');
    const [searched, setSearched] = useState<string | null>(null);
    const field = useRef<HTMLInputElement>(null);
    /** Adding someone takes the pressed button away, and the focus with it. Only
        from the keyboard (`detail` 0): on a phone it would raise the keyboard. */
    const byKeyboard = useRef(false);

    const current =
        !pending && searched !== null && normalUsername(username) === searched;
    const found = (current && state.found) || [];

    return (
        <div className="space-y-3">
            <form
                action={formAction}
                // The same again is a real question: whoever was pending may
                // have been taken off the list above since.
                onSubmit={() => setSearched(normalUsername(username))}
            >
                <label
                    htmlFor="member-username"
                    className={`${labelClass} mb-1 block`}
                >
                    {t('members.searchLabel')}
                </label>
                <div className={searchFrameClass}>
                    <input
                        ref={field}
                        id="member-username"
                        name="username"
                        type="text"
                        autoComplete="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        required
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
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
            </form>

            {current && <FormError message={state.error} />}
            {found.length > 0 && (
                <ul
                    className="space-y-2"
                    onClickCapture={(event) => {
                        byKeyboard.current = event.detail === 0;
                    }}
                >
                    {found.map((person) => (
                        <li
                            key={person.id}
                            className={`${cardClass} flex items-center gap-3 p-2! md:p-3!`}
                        >
                            <Avatar
                                name={person.name}
                                src={person.image}
                                className="size-8 text-sm md:size-10 md:text-base"
                            />
                            <div className="min-w-0 flex-1">
                                <span className="display block truncate text-xl md:text-2xl">
                                    {person.name}
                                </span>
                                <span className="text-muted block truncate text-sm font-medium">
                                    @{person.username}
                                </span>
                            </div>
                            {person.standing ? (
                                <span
                                    className={`${badgeClass} border-line text-muted shrink-0 border`}
                                >
                                    {t(
                                        person.standing === 'member'
                                            ? 'members.member'
                                            : 'routines.pending'
                                    )}
                                </span>
                            ) : (
                                <ActionButton
                                    label={t('members.addPerson', {
                                        name: `${person.name} @${person.username}`,
                                    })}
                                    action={async () => {
                                        const result =
                                            await inviteRoutineMember(
                                                routineId,
                                                person.id
                                            );
                                        if (result) return result;
                                        setUsername('');
                                        setSearched(null);
                                        if (byKeyboard.current)
                                            field.current?.focus();
                                    }}
                                    success={t('toast.invited', {
                                        name: person.name,
                                    })}
                                    className={`${primaryClass} flex shrink-0 items-center gap-1 px-3! py-1! text-xs! md:gap-1.5 md:px-5! md:py-1.5! md:text-sm!`}
                                >
                                    <UserPlus
                                        size={14}
                                        aria-hidden
                                    />
                                    {t('members.add')}
                                </ActionButton>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
