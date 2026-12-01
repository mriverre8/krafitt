'use client';

import { useT } from '@/i18n/use-t';
import { EFFORTS, type Effort } from '@/lib/progress';
import {
    EFFORT_FILL,
    EFFORT_ICON,
    EFFORT_SAID,
    EFFORT_WORD,
} from '@/lib/effort';

export function EffortSelector({
    name,
    value,
    onChange,
}: {
    name: string;
    value: Effort;
    onChange: (effort: Effort) => void;
}) {
    const t = useT();

    return (
        <div
            role="radiogroup"
            aria-label={t('today.effortLabel', { n: name })}
            className="slot-in border-line divide-line bg-surface2 flex h-12 w-full min-w-0 divide-x overflow-hidden rounded-md border"
        >
            {EFFORTS.map((option) => {
                const Icon = EFFORT_ICON[option];
                const on = option === value;
                return (
                    <button
                        key={option}
                        autoFocus={on}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={t(EFFORT_SAID[option])}
                        onClick={() => onChange(option)}
                        className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-px transition-colors min-[360px]:px-0.5 md:flex-row md:gap-1.5 ${
                            on
                                ? EFFORT_FILL[option]
                                : 'text-muted hover:bg-surface hover:text-ink'
                        }`}
                    >
                        <Icon
                            size={16}
                            aria-hidden
                        />
                        {/* Under the glyph on a phone, where the four share
                            a narrow row; beside it from md up. */}
                        <span
                            aria-hidden
                            className="effort-word max-w-full truncate"
                        >
                            {t(EFFORT_WORD[option])}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
