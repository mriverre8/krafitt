'use client';

/**
 * How far through something is, one step per unit: the steps done in ink, the
 * rest blank. The next step is filled yellow only when what it measures
 * is under way — the active routine, the session being trained. Anywhere else
 * (a paused routine, someone else's, one not started) it is blank like the
 * rest: the yellow means "you are here, now", and nothing else may say it.
 */
export function ProgressLadder({
    done,
    total,
    label,
    active = false,
}: {
    done: number;
    total: number;
    label: string;
    /** What it measures is under way: the next step is filled yellow. */
    active?: boolean;
}) {
    const filled = Math.max(0, Math.min(done, total));

    if (total > 24) {
        return (
            <div
                role="img"
                aria-label={label}
                className="bg-surface2 h-2 w-full overflow-hidden rounded-xs"
            >
                <div
                    className="bg-ink h-full rounded-xs"
                    style={{
                        width: `${total > 0 ? (filled / total) * 100 : 0}%`,
                    }}
                />
            </div>
        );
    }

    return (
        <div
            role="img"
            aria-label={label}
            className="flex gap-1"
        >
            {Array.from({ length: total }, (_, index) => (
                <span
                    key={index}
                    className={`h-2 flex-1 rounded-xs ${
                        index < filled
                            ? 'bg-ink'
                            : index === filled && active
                              ? 'bg-mark'
                              : 'bg-surface2'
                    }`}
                />
            ))}
        </div>
    );
}
