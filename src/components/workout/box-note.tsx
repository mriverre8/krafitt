/**
 * What a number box reads back under its number and on its axis: seconds as
 * minutes, 0 kg as bodyweight. Goes straight after the input, inside a
 * `relative note-box` parent: globals.css lifts the number to make room, so
 * the two read as one figure rather than a note pinned to a corner.
 *
 * Also the change against last time once a set is banked — `+2.5 kg` in done
 * green, `−1 rep` in red pen — so the log reads as a comparison, not a list.
 *
 * Hidden from assistive tech: the box already announces its own value, and the
 * note only says it again in other words.
 */
export function BoxNote({
    children,
    tone,
}: {
    children: string;
    tone?: 'up' | 'down';
}) {
    return (
        <span
            aria-hidden
            data-note
            className={`figure pointer-events-none absolute inset-x-0 bottom-1.5 text-center text-xs leading-none font-semibold ${
                tone === 'up'
                    ? 'text-done-ink'
                    : tone === 'down'
                      ? 'text-danger'
                      : 'text-muted'
            }`}
        >
            {children}
        </span>
    );
}
