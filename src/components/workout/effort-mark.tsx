'use client';

import { useT } from '@/i18n/use-t';
import { DEFAULT_EFFORT, type Effort } from '@/lib/progress';
import { EFFORT_ICON, EFFORT_SAID, EFFORT_WORD } from '@/lib/effort';

const COLOUR = {
    fail: 'text-danger border-danger',
    hard: 'text-draft-ink border-draft-ink',
    easy: 'text-done-ink border-done-ink',
} as const;

/**
 * How the set felt, stamped on the corner of its reps box the way a coach
 * stamps a log page: the word in a ruled frame, set square, half
 * over the box's edge so it reads as put on the page rather than printed in
 * the field. On a phone the reps box has no room for a word, so the stamp is
 * the glyph alone; from md up it says the word beside it.
 *
 * Banked in front of you, it lands with a short thud. `faint` is last
 * session's answer, shown over an empty box: dashed and half-strength, a
 * stamp waiting to be made.
 */
export function EffortMark({
    effort,
    faint,
    landing,
}: {
    effort: Effort;
    faint?: boolean;
    /** Just banked in front of you: the stamp comes down. Loaded with the
        page, it is simply there. */
    landing?: boolean;
}) {
    const t = useT();
    if (effort === DEFAULT_EFFORT) return null;
    const Icon = EFFORT_ICON[effort];
    return (
        <span
            className={`stamp bg-surface pointer-events-none absolute -top-2 right-1 inline-flex max-w-[calc(100%-0.5rem)] items-center gap-0.5 rounded-[3px] border px-1 py-px ${COLOUR[effort]} ${
                faint ? 'border-dashed opacity-50' : landing ? 'stamp-in' : ''
            }`}
        >
            <span className="sr-only">{t(EFFORT_SAID[effort])}</span>
            <Icon
                size={11}
                strokeWidth={3}
                aria-hidden
                className="shrink-0"
            />
            <span
                aria-hidden
                className="hidden truncate md:inline"
            >
                {t(EFFORT_WORD[effort])}
            </span>
        </span>
    );
}
