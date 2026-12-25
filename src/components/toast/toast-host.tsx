'use client';

import { TOAST_MS, useToastStore } from '@/store/toast';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';

/** The colour of what happened, on the icon and the timer: an error reads in
    danger, like a `FormError`; anything else in ink, with the mark in done —
    or in pencil for a notice, which is not a job done. */
const tone = {
    success: {
        mark: 'text-done-ink',
        text: 'text-ink',
        bar: 'bg-done',
        Icon: CircleCheck,
    },
    notice: {
        mark: 'text-muted',
        text: 'text-ink',
        bar: 'bg-muted',
        Icon: Info,
    },
    error: {
        mark: 'text-danger',
        text: 'text-danger',
        bar: 'bg-danger',
        Icon: CircleAlert,
    },
};

/**
 * Newest on top: the stack hangs from the bottom edge, so a toast added above
 * moves nothing that is already there, and the oldest — the first to go —
 * leaves from the bottom while the rest settle down into its place.
 *
 * A sheet lifted off the page: the same surface and shadow every lifted
 * sheet in the app has.
 */
export function ToastHost() {
    const toasts = useToastStore((s) => s.toasts);
    const dismiss = useToastStore((s) => s.dismiss);
    const remove = useToastStore((s) => s.remove);

    return (
        <ol
            aria-live="polite"
            className="standalone:max-md:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4rem)] pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-sm flex-col"
        >
            {[...toasts].reverse().map(({ id, message, kind, leaving }) => {
                const { mark, text, bar, Icon } = tone[kind];
                return (
                    <li
                        key={id}
                        role={kind === 'error' ? 'alert' : 'status'}
                        data-leaving={leaving}
                        onAnimationEnd={(event) => {
                            if (event.animationName === 'toast-collapse')
                                remove(id);
                        }}
                        className="toast"
                    >
                        <div>
                            <div className="pt-2">
                                <div
                                    onClick={() => dismiss(id)}
                                    className="toast-slab border-line bg-surface shadow-lift pointer-events-auto relative flex cursor-pointer touch-manipulation items-start gap-2.5 overflow-hidden rounded-lg border px-3.5 pt-3 pb-3.5 select-none"
                                >
                                    <Icon
                                        size={16}
                                        aria-hidden
                                        className={`${mark} mt-0.5 shrink-0`}
                                    />
                                    <p
                                        className={`${text} min-w-0 flex-1 text-sm leading-snug font-semibold`}
                                    >
                                        {message}
                                    </p>
                                    <span
                                        aria-hidden
                                        onAnimationEnd={() => dismiss(id)}
                                        style={
                                            {
                                                '--toast-ms': `${TOAST_MS[kind]}ms`,
                                            } as React.CSSProperties
                                        }
                                        className={`${bar} toast-timer absolute inset-x-0 bottom-0 h-0.5 origin-left`}
                                    />
                                </div>
                            </div>
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
