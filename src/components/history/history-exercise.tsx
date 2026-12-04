'use client';

import { useT } from '@/i18n/use-t';
import {
    DEFAULT_EFFORT,
    SET_PARTS,
    setMove,
    toEffort,
    type SetMove,
    type SetPart,
    type SetValue,
    type WeekState,
} from '@/lib/progress';
import { EFFORT_ICON, EFFORT_SAID } from '@/lib/effort';
import { PERIOD_WORDS, type Period } from '@/lib/period';
import { formatLogged, formatReps, isTimed } from '@/lib/reps';
import { setName, setPlaces, setShortLabel } from '@/lib/sets';
import { cardClass, iconButtonClass } from '@/lib/ui';
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ExerciseView } from '@/components/workout/workout-exercise';

/** A past cell that opens the log. The button stays the size of what it
    shows, so the table lays out as before; a layer under it spans the whole
    cell (its `relative` box) and takes the tap, highlighted as a soft tile. */
const pastButtonClass =
    'inline-flex cursor-pointer items-center before:absolute before:inset-0.5 before:-z-10 before:rounded-md hover:before:bg-surface2 focus-visible:before:bg-surface2';

export type HistoryRow = {
    week: number;
    state: WeekState;
    /** A week that is over, or a day of this one done in full and off the
        home screen: its cells open the log, given `onLog`. */
    editable?: boolean;
    sets: Record<number, SetValue | undefined>;
};

export function HistoryExercise({
    exercise,
    rows,
    position,
    total,
    onSelect,
    period = 'week',
    onLog,
}: {
    exercise: ExerciseView;
    rows: HistoryRow[];
    position: number;
    total: number;
    onSelect: (position: number) => void;
    /** What each column counts: a week of a routine, a time a workout was done. */
    period?: Period;
    /** Given, a "not logged" cell is a button that fills it in. Only for whoever
        trains the routine: anyone else is reading their log. */
    onLog?: (week: number, setIndex: number) => void;
}) {
    const t = useT();
    const words = PERIOD_WORDS[period];
    const places = setPlaces(exercise.sets);
    const labels = places.map(setShortLabel);
    const names = places.map(setName);
    const count = {
        name: exercise.name,
        n: position + 1,
        total,
    };

    /** How a past cell that opens the log names itself: which set, which day. */
    const pastLabel = (
        key: 'progress.logPastLabel' | 'progress.editPastLabel',
        setIndex: number,
        week: number
    ) => t(key, { set: names[setIndex], when: t(words.label, { n: week }) });

    const carried: Record<number, SetValue | undefined> = {};
    const moves = rows.map((row) => {
        const forRow: Record<number, SetMove> = {};
        exercise.sets.forEach((_, setIndex) => {
            const value = row.sets[setIndex];
            if (!value) return;
            const before = carried[setIndex];
            if (before) forRow[setIndex] = setMove(value, before);
            carried[setIndex] = value;
        });
        return forRow;
    });

    /** The verdict reaches the part that earned it and everything under it: a
        heavier bar colours the whole set, a rep added to the same bar colours
        the reps and the mark beside them, and a set that only felt easier
        colours the mark alone. */
    const tone = (move: SetMove, part: SetPart) =>
        move && SET_PARTS.indexOf(part) >= SET_PARTS.indexOf(move.part)
            ? move.dir === 'up'
                ? 'text-done-ink'
                : 'text-danger'
            : 'text-ink';

    /* Every cell keeps a `w-2.5` slot on its right for the effort mark, and a
       `pl-2.5` the same width on its left to balance it: the numbers and
       symbols centre in the column, and the mark hangs off to the side. */

    /** The week being trained is banded down its whole column: with ten weeks
        side by side, "where am I" has to survive a horizontal scroll. The band is
        the highlighter, laid thin: the week you are on, as on Today. */
    const band = (row: HistoryRow) =>
        row.state === 'current' ? 'bg-mark/25 dark:bg-mark/10' : '';

    const box = useRef<HTMLDivElement>(null);
    const here = useRef<HTMLTableCellElement>(null);
    useEffect(() => {
        const cell = here.current;
        const wrap = box.current;
        if (!cell || !wrap) return;
        const corner = cell.parentElement!.firstElementChild as HTMLElement;
        const before = cell.previousElementSibling as HTMLElement;
        wrap.scrollLeft = before.offsetLeft - corner.offsetWidth;
    }, [exercise.id]);

    return (
        <section className={cardClass}>
            <div className="flex items-center justify-between gap-2">
                <h3 className="display min-w-0 truncate text-3xl">
                    {exercise.name}
                </h3>

                {total > 1 && (
                    <div className="flex shrink-0 items-center">
                        <button
                            type="button"
                            disabled={position === 0}
                            onClick={() => onSelect(position - 1)}
                            aria-label={t('progress.prevExercise')}
                            className={`${iconButtonClass} disabled:pointer-events-none disabled:opacity-30`}
                        >
                            <ChevronLeft
                                size={18}
                                aria-hidden
                            />
                        </button>
                        <p
                            role="status"
                            className="figure text-muted min-w-9 text-center text-sm"
                        >
                            <span className="sr-only">
                                {t('progress.exerciseCount', count)}
                            </span>
                            <span aria-hidden>
                                {t('progress.counter', count)}
                            </span>
                        </p>
                        <button
                            type="button"
                            disabled={position === total - 1}
                            onClick={() => onSelect(position + 1)}
                            aria-label={t('progress.nextExercise')}
                            className={`${iconButtonClass} disabled:pointer-events-none disabled:opacity-30`}
                        >
                            <ChevronRight
                                size={18}
                                aria-hidden
                            />
                        </button>
                    </div>
                )}
            </div>

            <div
                ref={box}
                className="relative mt-3 -mb-1 overflow-x-auto overscroll-x-none pb-1"
            >
                <table className="w-full min-w-max border-separate border-spacing-0 text-center">
                    <caption className="sr-only">
                        {t(words.caption, {
                            exercise: exercise.name,
                        })}
                    </caption>
                    <thead>
                        <tr>
                            <th
                                scope="col"
                                className="border-line bg-surface sticky left-0 z-10 border-r border-b-2 pr-3 pb-2 text-left"
                            >
                                <span className="sr-only">
                                    {t('progress.setColumn')}
                                </span>
                            </th>
                            {rows.map((row) => {
                                const complete = exercise.sets.every(
                                    (_, setIndex) => row.sets[setIndex]
                                );
                                const current = row.state === 'current';
                                const rule = current
                                    ? 'border-b-mark'
                                    : complete
                                      ? 'border-b-done'
                                      : 'border-b-line';

                                return (
                                    <th
                                        key={row.week}
                                        ref={current ? here : undefined}
                                        scope="col"
                                        className={`min-w-16 border-b-2 px-2 pb-2 font-normal ${rule} ${band(row)}`}
                                    >
                                        <span className="sr-only">
                                            {t(words.label, {
                                                n: row.week,
                                            })}
                                        </span>
                                        <span
                                            aria-hidden
                                            className={`figure inline-flex pl-2.5 text-sm leading-none ${
                                                current
                                                    ? 'text-ink'
                                                    : 'text-muted'
                                            }`}
                                        >
                                            {t(words.short, {
                                                n: row.week,
                                            })}
                                            <span className="w-2.5 shrink-0" />
                                        </span>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>

                    <tbody>
                        {exercise.sets.map((set, setIndex) => {
                            const rule =
                                setIndex === exercise.sets.length - 1
                                    ? ''
                                    : 'border-b border-b-line';
                            const sub = places[setIndex].kind !== 'normal';

                            return (
                                <tr key={setIndex}>
                                    <th
                                        scope="row"
                                        className={`border-line bg-surface sticky left-0 z-10 border-r py-2.5 pr-3 text-left font-normal ${rule}`}
                                    >
                                        <span className="sr-only">
                                            {`${t('progress.setLabel', {
                                                n: names[setIndex],
                                            })}, ${formatReps(set, t)}`}
                                        </span>
                                        <span aria-hidden>
                                            <span
                                                className={`figure block text-lg leading-none ${
                                                    sub
                                                        ? 'text-muted'
                                                        : 'text-ink'
                                                }`}
                                            >
                                                {labels[setIndex]}
                                            </span>
                                            <span className="text-muted mt-1 block text-[11px] whitespace-nowrap">
                                                {formatReps(set, t)}
                                            </span>
                                        </span>
                                    </th>

                                    {rows.map((row, rowIndex) => {
                                        const value = row.sets[setIndex];
                                        const cell = `px-2 py-2.5 ${rule} ${band(row)}`;
                                        // The button's hit area is drawn on
                                        // the cell itself, so it needs one
                                        // to lay it against.
                                        const tappable = `${cell} relative z-0`;

                                        if (value) {
                                            const move =
                                                moves[rowIndex][setIndex];
                                            const effort = toEffort(
                                                value.effort
                                            );
                                            const mark =
                                                effort !== DEFAULT_EFFORT ||
                                                move?.part === 'effort'
                                                    ? effort
                                                    : undefined;
                                            const Mark =
                                                mark && EFFORT_ICON[mark];
                                            // Reps read as a count; seconds
                                            // carry their own unit.
                                            const said = isTimed(set.repMode)
                                                ? t('progress.loggedResult', {
                                                      weight: value.weight,
                                                      result: formatLogged(
                                                          set.repMode,
                                                          value.reps,
                                                          t
                                                      ),
                                                  })
                                                : t('progress.logged', {
                                                      weight: value.weight,
                                                      reps: value.reps,
                                                  });

                                            const heard =
                                                said +
                                                (move
                                                    ? `, ${t(
                                                          move.dir === 'up'
                                                              ? 'progress.up'
                                                              : 'progress.down'
                                                      )}`
                                                    : '') +
                                                (mark
                                                    ? `, ${t(EFFORT_SAID[mark])}`
                                                    : '');
                                            const figure = (
                                                <span
                                                    aria-hidden
                                                    className="figure inline-flex items-start pl-2.5 text-base whitespace-nowrap"
                                                >
                                                    <span
                                                        className={tone(
                                                            move,
                                                            'weight'
                                                        )}
                                                    >
                                                        {value.weight === 0
                                                            ? t(
                                                                  'progress.bodyweight'
                                                              )
                                                            : value.weight}
                                                        ×
                                                    </span>
                                                    <span
                                                        className={tone(
                                                            move,
                                                            'reps'
                                                        )}
                                                    >
                                                        {formatLogged(
                                                            set.repMode,
                                                            value.reps,
                                                            t
                                                        )}
                                                    </span>
                                                    <span className="w-2.5 shrink-0">
                                                        {Mark && (
                                                            <Mark
                                                                size={10}
                                                                aria-hidden
                                                                strokeWidth={3}
                                                                className={`ml-0.5 ${tone(move, 'effort')}`}
                                                            />
                                                        )}
                                                    </span>
                                                </span>
                                            );

                                            // A day that is over can be fixed
                                            // from here; the one being trained
                                            // is fixed on the home screen.
                                            if (row.editable && onLog)
                                                return (
                                                    <td
                                                        key={row.week}
                                                        className={tappable}
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                onLog(
                                                                    row.week,
                                                                    setIndex
                                                                )
                                                            }
                                                            aria-label={`${heard}. ${pastLabel(
                                                                'progress.editPastLabel',
                                                                setIndex,
                                                                row.week
                                                            )}`}
                                                            className={
                                                                pastButtonClass
                                                            }
                                                        >
                                                            {figure}
                                                        </button>
                                                    </td>
                                                );
                                            return (
                                                <td
                                                    key={row.week}
                                                    className={cell}
                                                >
                                                    <span className="sr-only">
                                                        {heard}
                                                    </span>
                                                    {figure}
                                                </td>
                                            );
                                        }

                                        const missed = row.state === 'past';
                                        if (missed && row.editable && onLog)
                                            return (
                                                <td
                                                    key={row.week}
                                                    className={tappable}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onLog(
                                                                row.week,
                                                                setIndex
                                                            )
                                                        }
                                                        aria-label={`${t('progress.missed')}. ${pastLabel(
                                                            'progress.logPastLabel',
                                                            setIndex,
                                                            row.week
                                                        )}`}
                                                        className={`group figure text-muted hover:text-ink pl-2.5 text-base ${pastButtonClass}`}
                                                    >
                                                        <span
                                                            aria-hidden
                                                            className="group-hover:hidden group-focus-visible:hidden"
                                                        >
                                                            —
                                                        </span>
                                                        <Plus
                                                            size={14}
                                                            aria-hidden
                                                            strokeWidth={2.5}
                                                            className="hidden group-hover:block group-focus-visible:block"
                                                        />
                                                        <span className="w-2.5 shrink-0" />
                                                    </button>
                                                </td>
                                            );
                                        return (
                                            <td
                                                key={row.week}
                                                className={cell}
                                            >
                                                <span className="sr-only">
                                                    {t(
                                                        missed
                                                            ? 'progress.missed'
                                                            : 'progress.upcoming'
                                                    )}
                                                </span>
                                                <span
                                                    aria-hidden
                                                    className={`figure inline-flex pl-2.5 text-base ${
                                                        missed
                                                            ? 'text-muted'
                                                            : 'text-line'
                                                    }`}
                                                >
                                                    {missed ? '—' : '·'}
                                                    <span className="w-2.5 shrink-0" />
                                                </span>
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* The cells give no sign of being pressable until pointed at,
                and a phone never points: said once, under the table. */}
            {onLog && (
                <p className="text-muted mt-3 flex items-center gap-1.5 text-xs">
                    <Pencil
                        size={12}
                        aria-hidden
                        className="shrink-0"
                    />
                    {t('progress.editHint')}
                </p>
            )}
        </section>
    );
}
