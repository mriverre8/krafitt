import { cancelRoutineInvite, removeRoutineMember } from '@/app/actions';
import { ActionButton } from '@/components/ui/action-button';
import { Avatar } from '@/components/ui/avatar';
import { getT } from '@/i18n/server';
import type { FoundUser } from '@/lib/forms';
import { routineInvites, routineMembers } from '@/lib/queries';
import { cardClass, labelClass, removeButtonClass } from '@/lib/ui';
import { Trash, X } from 'lucide-react';
import Link from 'next/link';

const rowClass = 'flex items-center gap-3 p-2! md:p-3!';

function Person({ person }: { person: FoundUser }) {
    return (
        <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
                href={`/profile/${person.id}`}
                aria-hidden
                tabIndex={-1}
                className="shrink-0"
            >
                <Avatar
                    name={person.name}
                    src={person.image}
                    className="size-8 text-sm md:size-10 md:text-base"
                />
            </Link>
            <Link
                href={`/profile/${person.id}`}
                className="hover:text-accent min-w-0 transition-colors"
            >
                <span className="display block truncate text-xl md:text-2xl">
                    {person.name}
                </span>
                <span className="text-muted block truncate text-sm font-medium">
                    @{person.username}
                </span>
            </Link>
        </div>
    );
}

/** Members first, a sheet each, then whoever was asked and has not answered
    yet, ruled on one sheet: the heading says once what they are waiting on,
    and their button takes the invitation back. */
export async function MemberRows({ routineId }: { routineId: string }) {
    const [members, invites, t] = await Promise.all([
        routineMembers(routineId),
        routineInvites(routineId),
        getT(),
    ]);

    if (members.length === 0 && invites.length === 0)
        return (
            <div className={`${cardClass} p-4!`}>
                <h2 className="display text-4xl">{t('members.emptyTitle')}</h2>
                <p className="text-muted mt-3 max-w-sm text-base">
                    {t('members.empty')}
                </p>
            </div>
        );

    return (
        <div className="space-y-6">
            {members.length > 0 && (
                <section aria-labelledby="members">
                    <h2
                        id="members"
                        className={`${labelClass} mb-2`}
                    >
                        {t('members.members', { count: members.length })}
                    </h2>
                    <ul className="space-y-3">
                        {members.map((person) => (
                            <li
                                key={person.id}
                                className={`${cardClass} ${rowClass}`}
                            >
                                <Person person={person} />
                                <ActionButton
                                    action={removeRoutineMember.bind(
                                        null,
                                        routineId,
                                        person.id
                                    )}
                                    label={t('members.remove', {
                                        name: person.name,
                                    })}
                                    confirm={{
                                        title: t('members.removeTitle'),
                                        message: t('members.removeConfirm', {
                                            name: person.name,
                                        }),
                                    }}
                                    className={`${removeButtonClass} -my-1.5`}
                                >
                                    <Trash
                                        size={16}
                                        aria-hidden
                                    />
                                </ActionButton>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {invites.length > 0 && (
                <section aria-labelledby="invites">
                    <h2
                        id="invites"
                        className={`${labelClass} mb-2`}
                    >
                        {t('members.invites', { count: invites.length })}
                    </h2>
                    <ul className={`${cardClass} divide-line divide-y p-0!`}>
                        {invites.map((person) => (
                            <li
                                key={person.id}
                                className={rowClass}
                            >
                                <Person person={person} />
                                <ActionButton
                                    action={cancelRoutineInvite.bind(
                                        null,
                                        routineId,
                                        person.id
                                    )}
                                    label={t('members.cancelInviteTo', {
                                        name: person.name,
                                    })}
                                    confirm={{
                                        title: t('members.cancelInvite'),
                                        message: t(
                                            'members.cancelInviteConfirm',
                                            { name: person.name }
                                        ),
                                        confirmLabel: t('members.cancelInvite'),
                                        dismissLabel: t('members.keepInvite'),
                                    }}
                                    className={`${removeButtonClass} -my-1.5`}
                                >
                                    <X
                                        size={16}
                                        aria-hidden
                                    />
                                </ActionButton>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
