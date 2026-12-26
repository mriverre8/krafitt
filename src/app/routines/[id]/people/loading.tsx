import {
    BackBar,
    Bar,
    Copy,
    FollowRowsSkeleton,
    Skeleton,
} from '@/components/ui/skeleton';
import { eyebrowLine } from '@/lib/ui';

export default function Loading() {
    return (
        <Skeleton>
            <div>
                <BackBar />
                <div className="mt-5">
                    <Copy
                        k="members.title"
                        className="display text-6xl"
                    />
                    <Bar className="mt-2 h-5 w-40" />
                </div>
                <Copy
                    k="members.subtitle"
                    className="text-muted mt-2 text-sm"
                />
            </div>

            <div>
                <Bar className={`mb-2 w-28 ${eyebrowLine}`} />
                <FollowRowsSkeleton />
            </div>

            <div>
                <Bar className={`mb-1 w-40 ${eyebrowLine}`} />
                <Bar className="h-12 w-full rounded-md" />
            </div>
        </Skeleton>
    );
}
