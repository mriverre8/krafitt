import { createRoutine } from '@/app/actions';
import { CreateRoutineForm } from '@/components/routine/create-routine-form';
import {
    RoutineList,
    SharedOwnerBlocks,
} from '@/components/routine/routine-lists';
import { RoutineTabs } from '@/components/routine/routine-tabs';
import { getT } from '@/i18n/server';
import { currentUser } from '@/lib/auth';
import { PREVIEW_SIZE } from '@/lib/pagination';
import {
    countRequests,
    countRoutines,
    countSharingOwners,
    routinesOf,
    sharingOwners,
} from '@/lib/queries';
import { ghostClass } from '@/lib/ui';
import Link from 'next/link';
import { redirect } from 'next/navigation';

export default async function RoutinesPage() {
    const user = await currentUser();
    if (!user) redirect('/');

    const preview = { skip: 0, take: PREVIEW_SIZE };
    const [total, routines, totalOwners, owners, requests, t] =
        await Promise.all([
            countRoutines(user.id),
            routinesOf(user.id, preview),
            countSharingOwners(user.id),
            sharingOwners(user.id, preview),
            countRequests(user.id),
            getT(),
        ]);

    const viewMore = (href: string) => (
        <Link
            href={href}
            className={`${ghostClass} block text-center`}
        >
            {t('routines.viewMore')}
        </Link>
    );

    return (
        <RoutineTabs
            requests={requests}
            mine={
                <>
                    <RoutineList routines={routines} />
                    {total > PREVIEW_SIZE && viewMore('/routines/all')}
                    <CreateRoutineForm action={createRoutine} />
                </>
            }
            shared={
                <>
                    <SharedOwnerBlocks owners={owners} />
                    {totalOwners > PREVIEW_SIZE &&
                        viewMore('/routines/shared/all')}
                </>
            }
        />
    );
}
