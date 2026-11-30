import { Bar, Line, Skeleton } from '@/components/ui/skeleton';
import { barClass, cardClass } from '@/lib/ui';

/** `TodayWorkout`: the day's header card, a card per exercise as it is read
    before training, and the bar its button sits in. */
export default function Loading() {
    return (
        <Skeleton>
            <div className="space-y-4">
                <div className="border-line bg-surface shadow-sheet space-y-4 rounded-lg border p-5">
                    <div className="flex items-start justify-between gap-3">
                        <Bar className="h-12 w-3/4" />
                        <Bar className="h-8 w-24" />
                    </div>
                    <Bar className="h-5 w-full" />
                    <Bar className="h-4 w-full" />
                </div>

                {/* What is trained — the day, the week — over the log. The
                    ladder and its count live in the card above, and only once
                    the day is under way, which is not how the page is read
                    first. */}
                <div className="flex gap-2">
                    <Bar className="h-11 flex-1 rounded-md" />
                    <Bar className="h-11 flex-1 rounded-md" />
                </div>

                {[0, 1, 2].map((exercise) => (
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

                {/* The bar at the end: the move itself, across the width. */}
                <div className={barClass}>
                    <Bar className="h-[46.5px] w-full rounded-md" />
                </div>
            </div>
        </Skeleton>
    );
}
