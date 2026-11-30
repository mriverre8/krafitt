/** The block's extent, one step per week: the weeks behind in ink, this one
    under the highlighter, the ones ahead still blank. Decoration for the
    "Week n of m" written next to it, so hidden from assistive tech. */
export function WeekRail({ week, weeks }: { week: number; weeks: number }) {
    return (
        <ol
            aria-hidden
            className="flex items-end gap-1"
        >
            {Array.from({ length: weeks }, (_, index) => (
                <li
                    key={index}
                    className={`flex-1 rounded-[3px] ${
                        index + 1 < week
                            ? 'bg-ink h-2'
                            : index + 1 === week
                              ? 'highlight ring-ink h-4 ring-1'
                              : 'bg-line h-2'
                    }`}
                />
            ))}
        </ol>
    );
}
