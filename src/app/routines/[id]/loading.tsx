import {
    BackBar,
    Bar,
    DaySwitcherSkeleton,
    Line,
    Skeleton,
} from '@/components/ui/skeleton';
import { cardClass, eyebrowLine } from '@/lib/ui';

export default function Loading() {
    return (
        <Skeleton>
            <div>
                <BackBar />
                <Bar className="mt-5 h-13.5 w-2/3" />
                <div className="mt-2 flex items-center justify-between gap-3">
                    <Bar className={`w-56 ${eyebrowLine}`} />
                    <Bar className="h-5.5 w-16 shrink-0 md:h-[23.6px]" />
                </div>
            </div>

            {/* The column of moves: the two its owner always lands with — the
                way into editing, and start or pause — and not the log,
                which is there only once the routine has been trained. */}
            <div className="flex flex-col gap-3">
                <Bar className="h-11 w-full rounded-md" />
                <Bar className="h-11 w-full rounded-md" />
            </div>

            <div className="space-y-6">
                <DaySwitcherSkeleton />

                {/* The day as `WorkoutEditor` reads it: a title over a card
                    per exercise, one ruled row per set. */}
                <div>
                    <Bar className="h-[32.4px] w-1/2" />
                    <div className="mt-4 space-y-4">
                        {[0, 1].map((exercise) => (
                            <div
                                key={exercise}
                                className={cardClass}
                            >
                                <Bar className="h-[21.6px] w-1/2" />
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
