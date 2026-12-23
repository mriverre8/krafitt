'use client';

import type { RoutineStats, StalledExercise } from '@/lib/stats';
import { showModal } from '@/store/modal';
import {
    useEffect,
    useRef,
    useState,
    type ComponentProps,
    type ReactNode,
} from 'react';
import { RoutineHistory } from '@/components/history/routine-history';
import { RoutineSummary } from '@/components/history/routine-summary';

/** The summary and the history under it, tied together: a stalled exercise
    picked from the first is the one the second opens on. */
export function RoutineProgress({
    stats,
    week,
    period = 'week',
    children,
    ...history
}: Omit<ComponentProps<typeof RoutineHistory>, 'initialExercise'> & {
    stats: RoutineStats;
    /** The week the summary says it is. */
    week: number;
    /** What sits between the two. */
    children?: ReactNode;
}) {
    const { days, durationWeeks } = history;
    const [picked, setPicked] = useState<
        (StalledExercise & { pick: number }) | null
    >(null);
    const box = useRef<HTMLDivElement>(null);

    // The history is under the summary, off screen on a phone. The day's tab
    // may also be out of sight along its own rack.
    useEffect(() => {
        if (!picked) return;
        box.current?.scrollIntoView({ block: 'start' });
        const tab = box.current?.querySelector<HTMLElement>(
            '[role="tab"][aria-selected="true"]'
        );
        tab?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        (tab ?? box.current)?.focus({ preventScroll: true });
    }, [picked]);

    return (
        <>
            <RoutineSummary
                stats={stats}
                week={week}
                weeks={durationWeeks}
                period={period}
                onStalled={() =>
                    showModal('stalled', {
                        exercises: stats.stalled.map((stalled) => ({
                            ...stalled,
                            name: days[stalled.day].exercises[stalled.exercise]
                                .name,
                            dayName:
                                days.length > 1
                                    ? days[stalled.day].name
                                    : undefined,
                        })),
                        period,
                        onPick: (stalled) =>
                            setPicked((last) => ({
                                ...stalled,
                                pick: (last?.pick ?? 0) + 1,
                            })),
                    })
                }
            />
            {children}
            <div
                ref={box}
                tabIndex={-1}
                className="scroll-mt-20 outline-none"
            >
                {/* A new key starts it over on the day and exercise picked,
                    even when it is the same one again. */}
                <RoutineHistory
                    key={picked?.pick ?? 0}
                    {...history}
                    period={period}
                    initialDay={picked?.day ?? history.initialDay}
                    initialExercise={picked?.exercise}
                />
            </div>
        </>
    );
}
