'use client';

import { useT } from '@/i18n/use-t';
import { badgeClass } from '@/lib/ui';
import { editorSpecs } from '@/lib/landing';

/** The editor's limits as a spec sheet: one ruled page, a row per spec, the
    number in the margin column the way a log page numbers its lines. */
export function EditorSpecs() {
    const t = useT();
    const specs = editorSpecs(t);

    return (
        <ul className="border-line bg-surface shadow-sheet divide-line divide-y overflow-hidden rounded-lg border">
            {specs.map(({ stat, Icon, title, body, chips }) => (
                <li
                    key={title}
                    className="grid grid-cols-[3.5rem_1fr] gap-x-4 p-4 sm:grid-cols-[5rem_1fr] sm:p-5"
                >
                    <span
                        aria-hidden
                        className="text-ink flex justify-center pt-0.5"
                    >
                        {stat !== undefined ? (
                            <span className="figure text-3xl leading-none sm:text-4xl">
                                {stat}
                            </span>
                        ) : (
                            Icon && <Icon size={24} />
                        )}
                    </span>
                    <div className="min-w-0 space-y-1.5">
                        <h3 className="text-lg leading-tight font-semibold">
                            {title}
                        </h3>
                        <p className="text-muted text-sm text-pretty">{body}</p>
                        {chips && (
                            <ul className="flex flex-wrap gap-1.5 pt-1.5">
                                {chips.map((chip) => (
                                    <li
                                        key={chip}
                                        className={`${badgeClass} border-line text-muted border`}
                                    >
                                        {chip}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}
