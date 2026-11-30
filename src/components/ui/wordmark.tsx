/** Placeholder wordmark until the new logo lands: the name in the display cut,
    full stop in highlighter — the mark the logbook puts on what matters. */
export function Wordmark({ className = '' }: { className?: string }) {
    return (
        <span className={`display inline-flex items-baseline ${className}`}>
            Krafitt
            <span
                aria-hidden
                className="bg-mark ring-ink ml-[0.06em] inline-block size-[0.2em] rounded-[0.04em] ring-1"
            />
        </span>
    );
}
