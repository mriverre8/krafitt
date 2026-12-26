'use client';

import { findRoutineMember, inviteRoutineMembers } from '@/app/actions';
import { PeoplePicker } from '@/components/routine/people-picker';
import { useT } from '@/i18n/use-t';
import { toast } from '@/store/toast';
import { UserPlus } from 'lucide-react';

export function MemberSearch({ routineId }: { routineId: string }) {
    const t = useT();

    return (
        <div className="space-y-5">
            <PeoplePicker
                find={(username) => findRoutineMember(routineId, username)}
                submit={(userIds) => inviteRoutineMembers(routineId, userIds)}
                onDone={(people) =>
                    toast(
                        people.length === 1
                            ? t('toast.invited', { name: people[0].name })
                            : t('toast.invitedMany', { count: people.length })
                    )
                }
                label={t('members.searchLabel')}
                listLabel="members.addTo"
                submitLabel={
                    <>
                        <UserPlus
                            size={14}
                            aria-hidden
                        />
                        {t('members.add')}
                    </>
                }
            />
        </div>
    );
}
