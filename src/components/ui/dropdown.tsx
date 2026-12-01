'use client';

import { iconButtonClass } from '@/lib/ui';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Where the menu is in its life. `entering` is the one commit it spends at
    rest before `open`, so the transition has a state to run from; `closing`
    keeps it mounted for as long as it takes to leave (`.t-dropdown` in
    globals.css). */
type Phase = 'closed' | 'entering' | 'open' | 'closing';

export function Dropdown({
    label,
    icon,
    className,
    align = 'right',
    children,
}: {
    label: string;
    icon: ReactNode;
    className?: string;
    align?: 'left' | 'right';
    children: (close: () => void) => ReactNode;
}) {
    const [phase, setPhase] = useState<Phase>('closed');
    const open = phase === 'entering' || phase === 'open';
    const ref = useRef<HTMLDivElement>(null);
    const panel = useRef<HTMLDivElement>(null);

    const close = () =>
        setPhase((value) => (value === 'closed' ? value : 'closing'));

    // Mounted at rest: read its layout so the browser has the resting scale
    // to start from, then open it on the next frame.
    useEffect(() => {
        if (phase !== 'entering') return;
        void panel.current?.offsetWidth;
        const frame = requestAnimationFrame(() => setPhase('open'));
        return () => cancelAnimationFrame(frame);
    }, [phase]);

    // Gone once the close has played. The timing comes from the stylesheet,
    // so the two can never drift apart.
    useEffect(() => {
        if (phase !== 'closing') return;
        const ms =
            parseFloat(
                getComputedStyle(document.documentElement).getPropertyValue(
                    '--dropdown-close-dur'
                )
            ) || 150;
        const timer = setTimeout(() => setPhase('closed'), ms);
        return () => clearTimeout(timer);
    }, [phase]);

    useEffect(() => {
        if (!open) return;

        function onMouseDown(event: MouseEvent) {
            if (!ref.current?.contains(event.target as Node)) close();
        }
        function onKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') close();
        }

        document.addEventListener('mousedown', onMouseDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onMouseDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    return (
        <div
            ref={ref}
            className="relative"
        >
            <button
                type="button"
                onClick={() => (open ? close() : setPhase('entering'))}
                aria-label={label}
                aria-expanded={open}
                className={className ?? iconButtonClass}
            >
                {icon}
            </button>

            {phase !== 'closed' && (
                <div
                    ref={panel}
                    aria-label={label}
                    // On its way out it is already gone for everyone but the
                    // eye: out of the accessibility tree and out of reach.
                    inert={phase === 'closing'}
                    aria-hidden={phase === 'closing' || undefined}
                    data-origin={align === 'left' ? 'top-left' : 'top-right'}
                    className={`t-dropdown ${
                        phase === 'open'
                            ? 'is-open'
                            : phase === 'closing'
                              ? 'is-closing'
                              : ''
                    } border-line bg-surface shadow-lift absolute top-full z-15 mt-2 flex w-56 flex-col gap-1 rounded-md border p-2 ${
                        align === 'left' ? 'left-0' : 'right-0'
                    }`}
                >
                    {children(close)}
                </div>
            )}
        </div>
    );
}
