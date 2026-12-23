'use client';

import {
    Copy,
    RoutineListSkeleton,
    SharedOwnersSkeleton,
    Skeleton,
    TabsSkeleton,
} from '@/components/ui/skeleton';
import { useSearchParams } from 'next/navigation';

export default function Loading() {
    const shared = useSearchParams().get('tab') === 'shared';

    return (
        <Skeleton>
            <Copy
                k={shared ? 'routines.sharedTitle' : 'nav.routines'}
                className={`display ${shared ? 'text-4xl leading-[3.45rem]! sm:text-6xl' : 'text-6xl'}`}
            />
            <TabsSkeleton />
            {shared ? <SharedOwnersSkeleton /> : <RoutineListSkeleton />}
        </Skeleton>
    );
}
