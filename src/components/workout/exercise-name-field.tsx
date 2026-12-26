'use client';

import { useT } from '@/i18n/use-t';
import { holds } from '@/lib/utils';
import {
    useEffect,
    useId,
    useRef,
    useState,
    type ComponentProps,
    type KeyboardEvent,
} from 'react';

/** The most suggestions the list holds at once: past that, typing narrows it. */
const SHOWN = 20;

/**
 * An exercise's name, which is also how a card picks back an exercise the day
 * archived: the list under the field offers those whose name holds what has
 * been typed, and picking one fills the name in — the server matches exercises
 * by name, so that is all bringing one back takes.
 *
 * A combobox of its own rather than a `<datalist>`: the browser draws that one
 * however it likes, at whatever width, and lets nobody style it.
 */
export function ExerciseNameField({
    value,
    onChange,
    suggestions,
    ...input
}: {
    value: string;
    onChange: (name: string) => void;
    /** Archived exercises of the day not on any card, by name. */
    suggestions: readonly string[];
} & Omit<ComponentProps<'input'>, 'value' | 'onChange'>) {
    const t = useT();
    const listId = useId();
    const [open, setOpen] = useState(false);
    /** The option the arrow keys are on, or -1 for none. */
    const [active, setActive] = useState(-1);

    const query = value.trim();
    const shown = suggestions
        .filter((name) => holds(name, query))
        .slice(0, SHOWN);
    const expanded = open && shown.length > 0;

    // The list grows out of the field the way a menu does (`.t-dropdown` in
    // globals.css): mounted at rest, its layout read so the browser has that
    // to start from, opened on the next frame. It leaves at once — it closes
    // on a pick or a blur, and a list lingering under a typed name would only
    // be in the way.
    const list = useRef<HTMLUListElement>(null);
    const [entered, setEntered] = useState(false);
    useEffect(() => {
        if (!expanded) return;
        void list.current?.offsetWidth;
        const frame = requestAnimationFrame(() => setEntered(true));
        return () => {
            cancelAnimationFrame(frame);
            setEntered(false);
        };
    }, [expanded]);

    function show() {
        setOpen(true);
        setActive(-1);
    }

    function pick(name: string) {
        onChange(name);
        setOpen(false);
        setActive(-1);
    }

    function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (shown.length === 0) return;
            const down = event.key === 'ArrowDown';
            setOpen(true);
            setActive((index) =>
                index < 0
                    ? down
                        ? 0
                        : shown.length - 1
                    : (index + (down ? 1 : -1) + shown.length) % shown.length
            );
        } else if (event.key === 'Enter' && expanded && active >= 0) {
            event.preventDefault();
            pick(shown[active]);
        } else if (event.key === 'Escape') {
            // Closes the list, and never wipes the name the way a search box
            // would on its own.
            event.preventDefault();
            setOpen(false);
        }
    }

    return (
        // Its own positioned box, so the list hangs from the field itself and
        // not from whatever the field sits in with it (a card puts the preview
        // checkbox under it, and the list would open below that).
        <div className="relative">
            <input
                {...input}
                type="search"
                role="combobox"
                autoComplete="off"
                aria-autocomplete="list"
                aria-expanded={expanded}
                aria-controls={expanded ? listId : undefined}
                aria-activedescendant={
                    expanded && active >= 0 ? `${listId}-${active}` : undefined
                }
                value={value}
                onChange={(event) => {
                    onChange(event.target.value);
                    show();
                }}
                onFocus={show}
                onClick={show}
                onBlur={() => setOpen(false)}
                onKeyDown={onKeyDown}
            />

            {expanded && (
                <ul
                    ref={list}
                    id={listId}
                    role="listbox"
                    aria-label={t('exercise.suggestions')}
                    data-origin="top-center"
                    className={`t-dropdown ${entered ? 'is-open' : ''} border-line bg-surface shadow-lift absolute top-full right-0 left-0 z-15 mt-1 flex max-h-72 flex-col gap-1 overflow-y-auto rounded-md border p-2`}
                >
                    {shown.map((name, index) => (
                        <li
                            key={name}
                            id={`${listId}-${index}`}
                            role="option"
                            aria-selected={index === active}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => pick(name)}
                            className="display text-muted hover:bg-surface2 hover:text-accent aria-selected:bg-surface2 aria-selected:text-accent cursor-pointer rounded-md px-2 py-2.5 text-xl transition-colors"
                        >
                            {name}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
