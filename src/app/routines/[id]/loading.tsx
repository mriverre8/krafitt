import {
    BackBar,
    Bar,
    DaySwitcherSkeleton,
    Line,
    Skeleton,
} from '@/components/ui/skeleton';
import { cardClass } from '@/lib/ui';

export default function Loading() {
    return (
        <Skeleton>
            <div>
                <BackBar />
                <Bar className="mt-5 h-[55.2px] w-2/3" />
                {/* The meta line runs to two lines on a phone, where the
                    options trigger beside it takes its room. */}
                <div className="mt-2 flex items-start justify-between gap-3">
                    <div className="h-10 min-w-0 flex-1 sm:h-5">
                        <Line
                            className="h-5"
                            bar="w-56 max-w-full"
                        />
                        <Line
                            className="h-5 sm:hidden"
                            bar="w-16"
                        />
                    </div>
                    <Bar className="h-5.5 w-16 shrink-0 md:h-[23.6px]" />
                </div>
            </div>

            {/* The moves of a routine under way: the way into editing beside
                its log, and the pause across the width under them. */}
            <div className="flex flex-wrap gap-2">
                <Bar className="h-12 min-w-[calc(50%-0.25rem)] flex-1 rounded-md" />
                <Bar className="h-12 min-w-[calc(50%-0.25rem)] flex-1 rounded-md" />
                <Bar className="h-12 w-full rounded-md" />
            </div>

            <div className="space-y-6">
                <DaySwitcherSkeleton />

                {/* The day as `WorkoutEditor` reads it: a title over a card
                    per exercise, one ruled row per set. */}
                <div>
                    <Bar className="h-[33.1px] w-1/2" />
                    <div className="mt-4 space-y-4">
                        {[0, 1].map((exercise) => (
                            <div
                                key={exercise}
                                className={cardClass}
                            >
                                <Bar className="h-[22.1px] w-1/2" />
                                <div className="mt-4">
                                    {[0, 1, 2].map((set) => (
                                        <div
                                            key={set}
                                            className={`flex justify-between gap-3 ${
                                                set
                                                    ? 'border-line mt-3 border-t pt-3 pb-1'
                                                    : 'pb-1'
                                            }`}
                                        >
                                            <Line
                                                className="h-6"
                                                bar="w-20"
                                            />
                                            <Line
                                                className="h-6"
                                                bar="w-16"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </Skeleton>
    );
}
