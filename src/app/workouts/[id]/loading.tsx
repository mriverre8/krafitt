import { BackBar, Bar, Line, Skeleton } from '@/components/ui/skeleton';
import { cardClass } from '@/lib/ui';

/** The routine page's skeleton without its days: a workout has one, and the
    editor draws it with no title of its own. */
export default function Loading() {
    return (
        <Skeleton>
            <div>
                <BackBar />
                <Bar className="mt-5 h-[55.2px] w-2/3" />
                <div className="mt-2 flex items-center justify-between gap-3">
                    <Line
                        className="h-5"
                        bar="w-56"
                    />
                    <Bar className="h-5.5 w-16 shrink-0 md:h-[23.6px]" />
                </div>
            </div>

            {/* The column of moves: the two its owner always lands with — the
                way into editing, and start or finish — and not the log,
                which is there only once something has been logged. */}
            <div className="flex flex-col gap-2">
                <Bar className="h-12 w-full rounded-md" />
                <Bar className="h-12 w-full rounded-md" />
            </div>

            <div className="space-y-4">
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
        </Skeleton>
    );
}
