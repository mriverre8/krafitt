'use client';

/**
 * One block of the landing page: a heading that says what the block shows,
 * a lead under it, and the real product component as the proof.
 */

import type { TKey } from '@/i18n/config';
import { useT } from '@/i18n/use-t';
import type { ReactNode } from 'react';

export function Section({
    id,
    title,
    lead,
    children,
}: {
    id: string;
    title: TKey;
    lead: TKey;
    children: ReactNode;
}) {
    const t = useT();

    return (
        <section
            id={id}
            aria-labelledby={`${id}-title`}
            className="scroll-mt-24 space-y-6"
        >
            <div className="max-w-xl space-y-3">
                <h2
                    id={`${id}-title`}
                    className="display text-[2.75rem] text-balance sm:text-6xl"
                >
                    {t(title)}
                </h2>
                <p className="text-muted text-base text-pretty sm:text-lg">
                    {t(lead)}
                </p>
            </div>
            {children}
        </section>
    );
}
