import {
    BackBar,
    Bar,
    Copy,
    RoutineListSkeleton,
    SearchSkeleton,
    Skeleton,
} from '@/components/ui/skeleton';

export default function Loading() {
    return (
        <Skeleton>
            <div>
                <BackBar />
                <div className="mt-5 flex items-center gap-3">
                    <Bar className="size-12 shrink-0 rounded-md" />
                    <Bar className="h-[55.2px] w-1/2" />
                </div>
                <Copy
                    k="routines.sharedTitle"
                    className="text-muted mt-2 text-sm font-medium"
                />
            </div>
            <SearchSkeleton />
            <RoutineListSkeleton badge={false} />
        </Skeleton>
    );
}
