'use client';

import { useT } from '@/i18n/use-t';
import { Inbox } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRef, type KeyboardEvent, type ReactNode } from 'react';

const tabs = [
    {
        id: 'mine',
        href: '/routines',
        label: 'routines.title',
        title: 'nav.routines',
    },
    {
        id: 'shared',
        href: '/routines?tab=shared',
        label: 'routines.sharedTitle',
        title: 'routines.sharedTitle',
    },
] as const;

/** The long title goes smaller on a phone to stay on one line, in a line box as
    tall as the short one's: changing tab moves nothing under it. */
const titleClass = (shared: boolean) =>
    `display ${shared ? 'text-4xl leading-[3.45rem]! sm:text-6xl' : 'text-6xl'}`;

const tabClass = (selected: boolean) =>
    `font-display -mb-0.5 border-b-2 pb-2 text-sm font-semibold transition-colors ${
        selected
            ? 'border-mark text-ink'
            : 'text-muted hover:text-accent border-transparent'
    }`;

/**
 * The routines index: the user's own and the ones shared with them, both here
 * from the start, so changing tab asks the server for nothing. Which one is
 * open lives in the URL — a reload, or coming back from a full list, lands on
 * it — and replaces the history entry, so back leaves the screen in one go.
 *
 * `requests` is how many are waiting on the user: the tab to answer them only
 * shows while there is something to answer.
 */
export function RoutineTabs({
    requests = 0,
    mine,
    shared,
}: {
    requests?: number;
    mine: ReactNode;
    shared: ReactNode;
}) {
    const t = useT();
    const listRef = useRef<HTMLDivElement>(null);
    const index = useSearchParams().get('tab') === 'shared' ? 1 : 0;
    const panels = { mine, shared };

    function select(next: number) {
        if (next !== index)
            window.history.replaceState(null, '', tabs[next].href);
    }

    function onKeyDown(event: KeyboardEvent) {
        let next: number;
        // Two tabs: either arrow, wrapping round, is the other one.
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft')
            next = 1 - index;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = 1;
        else return;
        event.preventDefault();
        select(next);
        listRef.current
            ?.querySelectorAll<HTMLElement>('[role="tab"]')
            [next].focus();
    }

    return (
        <div className="space-y-6">
            <h1 className={titleClass(index === 1)}>{t(tabs[index].title)}</h1>

            <div className="border-line flex gap-6 border-b-2">
                <div
                    ref={listRef}
                    role="tablist"
                    aria-label={t('nav.routines')}
                    onKeyDown={onKeyDown}
                    className="flex gap-6"
                >
                    {tabs.map(({ id, label }, position) => {
                        const selected = position === index;
                        return (
                            <button
                                key={id}
                                type="button"
                                role="tab"
                                id={`routines-tab-${id}`}
                                aria-controls={`routines-panel-${id}`}
                                aria-selected={selected}
                                tabIndex={selected ? 0 : -1}
                                onClick={() => select(position)}
                                className={tabClass(selected)}
                            >
                                {t(label)}
                            </button>
                        );
                    })}
                </div>
                <RequestsTab count={requests} />
            </div>

            {tabs.map(({ id }, position) => (
                <div
                    key={id}
                    role="tabpanel"
                    id={`routines-panel-${id}`}
                    aria-labelledby={`routines-tab-${id}`}
                    hidden={position !== index}
                    className="space-y-6"
                >
                    {panels[id]}
                </div>
            ))}
        </div>
    );
}

/**
 * The way into what is waiting on the user's answer, drawn as the last tab of
 * a row. Each section keeps its own inbox — routines are sent to the one,
 * workouts to the other — and `count` is that section's. Nothing waiting,
 * nothing drawn.
 */
export function RequestsTab({
    count,
    section = '/routines',
}: {
    count: number;
    section?: '/routines' | '/workouts';
}) {
    const t = useT();
    if (count <= 0) return null;

    return (
        <Link
            href={`${section}/requests`}
            aria-label={t('requests.tab', { count })}
            className={`${tabClass(false)} ml-auto flex items-center gap-1.5`}
        >
            <Inbox
                size={16}
                strokeWidth={2.5}
                aria-hidden
            />
            <span className="hidden sm:inline">{t('requests.title')}</span>
            <span className="bg-mark text-on-mark grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.625rem] leading-none">
                {count}
            </span>
        </Link>
    );
}
