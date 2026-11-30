import {
    BackBar,
    Bar,
    Copy,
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
                <div className="mt-5">
                    <Copy
                        k="progress.title"
                        className="display text-6xl"
                    />
                    <Bar className="mt-2 h-5 w-40" />
                </div>
            </div>

            {/* `RoutineSummary`: one ruled sheet of six ledger rows, label
                and caption left and the figure right, with the effort strip
                under a rule. Its heading is for screen readers only. */}
            <div className="border-line bg-surface shadow-sheet overflow-hidden rounded-lg border">
                <div className="divide-line divide-y">
                    {[0, 1, 2, 3, 4, 5].map((row) => (
                        <div
                            key={row}
                            className="flex items-center justify-between gap-4 px-4 py-3"
                        >
                            <div className="min-w-0 flex-1">
                                <Line
                                    className="h-5"
                                    bar="w-24"
                                />
                                {/* Records explains itself over two lines on a phone. */}
                                <div
                                    className={row === 4 ? 'h-8 md:h-4' : 'h-4'}
                                >
                                    <Line
                                        className="h-4"
                                        bar="w-48 max-w-full"
                                    />
                                </div>
                            </div>
                            <Bar className="h-6 w-16 shrink-0" />
                        </div>
                    ))}
                </div>
                <div className="border-line space-y-2.5 border-t p-4">
                    <Bar className={`w-40 ${eyebrowLine}`} />
                    <Bar className="h-3 w-full rounded-sm" />
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {[0, 1, 2, 3].map((effort) => (
                            <Bar
                                key={effort}
                                className="h-4 w-20"
                            />
                        ))}
                    </div>
                </div>
            </div>

            {/* `ExportButton`: the stacked secondary under the summary. */}
            <Bar className="h-12 w-full rounded-md" />

            <div className="space-y-8">
                <DaySwitcherSkeleton />

                <div className="space-y-4">
                    <div className="h-[33.1px]">
                        <Bar className="h-[33.1px] w-1/2" />
                    </div>
                    <Line
                        className="h-6"
                        bar="w-56"
                    />
                    <div className={cardClass}>
                        <div className="flex h-11 items-center justify-between gap-2 md:h-8.5">
                            <Bar className="h-[27.6px] w-1/2" />
                            <Bar className="h-5 w-24 shrink-0" />
                        </div>
                        {/* The table: its head row, then a row per set
                            with the set's number over its range. */}
                        <div className="mt-3 space-y-px">
                            <Bar className="h-10.5 w-full" />
                            {[0, 1, 2].map((set) => (
                                <Bar
                                    key={set}
                                    className="h-15 w-full"
                                />
                            ))}
                        </div>
                    </div>

                    {/* `ExerciseStats`: best set and estimated max side by
                        side, then the two weeks of volume. */}
                    <div className={`${cardClass} space-y-4`}>
                        <div className="grid grid-cols-2 gap-4">
                            {[0, 1].map((figure) => (
                                <div key={figure}>
                                    <Bar className={`w-24 ${eyebrowLine}`} />
                                    <Bar className="mt-1 h-7.5 w-20" />
                                    <div className="mt-1 h-8">
                                        <Line
                                            className="h-4"
                                            bar="w-16"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="space-y-2">
                            <div className="flex h-9 items-start justify-between gap-2">
                                <Bar className={`w-48 ${eyebrowLine}`} />
                                <Bar className="h-3.5 w-16" />
                            </div>
                            {[0, 1].map((week) => (
                                <div
                                    key={week}
                                    className="flex h-5 items-center gap-3"
                                >
                                    <Bar className="h-3 w-14" />
                                    <Bar className="h-2.5 flex-1" />
                                    <Bar className="h-3.5 w-14" />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </Skeleton>
    );
}
