'use client';

import { useLocale, useT } from '@/i18n/use-t';
import type { Logs } from '@/lib/progress';
import { PERIOD_WORDS, type Period } from '@/lib/period';
import { formatLogged, formatSeconds } from '@/lib/reps';
import type { SetTrend, StatsExercise } from '@/lib/stats';
import { useState } from 'react';

/** The plot's height, in pixels: heights are worked out in them, widths in per
    cent, so it fills the card with nothing to measure. */
const HEIGHT = 176;
/** Sets on the same weight would hide each other: each line is drawn this many
    pixels under the one before. */
const NUDGE = 3;
/** The least two set numbers can be apart at the end of their lines. */
const NAME_GAP = 13;
/** Past this many weeks a dot on each would be a string of beads. */
const MOST_DOTS = 12;

/** How many `--line-n` there are. Past them the colours start over, and the
    stroke changes to tell them apart. */
const COLORS = 8;
const DASHES = [undefined, '8 6', '1 6'];
const strokeOf = (index: number) => ({
    color: `var(--line-${(index % COLORS) + 1})`,
    dash: DASHES[Math.floor(index / COLORS) % DASHES.length],
});

/** Round numbers around what was logged: five at most, never from zero — the
    2.5 kg a set went up have to be seen. */
export function chartTicks(values: readonly number[]): number[] {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step =
        [1, 2, 5, 10, 20, 50, 100, 200].find((s) => (max - min) / s <= 3) ??
        500;
    let low = Math.floor(min / step) * step;
    let high = Math.ceil(max / step) * step;
    if (low === high) {
        low = Math.max(0, low - step);
        high += step;
    }
    return Array.from(
        { length: Math.round((high - low) / step) + 1 },
        (_, i) => low + i * step
    );
}

/** The sets of an exercise over the weeks: one line with their average, or a
    line for each. */
export function SetChart({
    exercise,
    weeks,
    trend,
    period = 'week',
}: {
    exercise: StatsExercise & { name: string };
    weeks: Record<number, Logs>;
    trend: SetTrend;
    period?: Period;
}) {
    const t = useT();
    const words = PERIOD_WORDS[period];
    const locale = useLocale();
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    // A weight as it was logged: 61.25 is not 61.3.
    const exact = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
    const [splitOn, setSplitOn] = useState(false);
    const [picked, setPicked] = useState<number | null>(null);

    const { unit, lines, mean } = trend;
    const last = trend.weeks.length - 1;
    // Kept as a week, not a position: the next exercise opens on the same one.
    const found = picked === null ? -1 : trend.weeks.indexOf(picked);
    const at = found < 0 ? last : found;
    const week = trend.weeks[at];
    const canSplit = lines.length > 1;
    const split = splitOn && canSplit;

    // Off every set in both views, so the scale holds still on the switch.
    const ticks = chartTicks(
        lines.flatMap((line) => line.values.filter((v) => v !== null))
    );
    const low = ticks[0];
    const high = ticks[ticks.length - 1];
    const x = (index: number) => (index / last) * 100;
    const y = (value: number) => (1 - (value - low) / (high - low)) * HEIGHT;

    const drawn = split
        ? lines.map((line, index) => ({
              key: line.setIndex,
              name: String(line.ordinal),
              values: line.values,
              nudge: (index - (lines.length - 1) / 2) * NUDGE,
              ...strokeOf(index),
          }))
        : [
              {
                  key: -1,
                  name: '',
                  values: mean.map((m) => m?.value ?? null),
                  nudge: 0,
                  color: 'var(--ink)',
                  dash: undefined,
              },
          ];

    // Each number sits where its line ends, pushed down off the one above it,
    // and the lot of them back up if that runs past the bottom.
    let below = -Infinity;
    const names = drawn
        .map((line) => ({
            key: line.key,
            name: line.name,
            top: y(line.values.findLast((v) => v !== null)!) + line.nudge,
        }))
        .sort((a, b) => a.top - b.top)
        .map((name) => {
            below = Math.max(name.top, below + NAME_GAP);
            return { ...name, top: below };
        });
    const over = Math.max(0, below - HEIGHT);

    // As many week numbers as a phone has room for, the last one always.
    const every = Math.ceil(trend.weeks.length / 8);
    const named = (index: number) => (last - index) % every === 0;

    const average = mean[at];
    const said = split
        ? lines.map((line, index) => {
              const value = weeks[week]?.[exercise.id]?.[line.setIndex];
              return {
                  key: line.setIndex,
                  stroke: strokeOf(index),
                  label: t('progress.setLabel', { n: line.ordinal }),
                  value: value
                      ? `${value.weight === 0 ? t('progress.bodyweight') : exact.format(value.weight)}×${formatLogged(
                            exercise.sets[line.setIndex].repMode,
                            value.reps,
                            t
                        )}`
                      : '—',
              };
          })
        : [];
    const averageSaid = !average
        ? t('progress.missed')
        : unit === 'kg'
          ? `${number.format(average.value)} kg${
                average.reps === null ? '' : ` × ${number.format(average.reps)}`
            }`
          : unit === 'seconds'
            ? formatSeconds(Math.round(average.value), t)
            : number.format(average.value);

    return (
        <div className="tabular-nums">
            <h4 className="text-muted text-xs">
                {t(words.chart, {
                    what: t(
                        `progress.chart.${split ? 'each' : 'mean'}.${unit}`
                    ),
                })}
                {unit === 'kg' && ' (kg)'}
            </h4>

            {/* The plot is inset from its rules, and leaves room for the
                kilos on the left and the set numbers on the right. */}
            <div className="has-[:focus-visible]:outline-accent relative mt-2 rounded-sm pt-6 pr-[43px] pl-11 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2">
                <div
                    aria-hidden
                    className="relative"
                    style={{ height: HEIGHT }}
                >
                    {ticks.map((tick) => (
                        <div
                            key={tick}
                            className="border-line absolute -inset-x-3.5 border-t"
                            style={{ top: y(tick) }}
                        >
                            <span className="text-muted absolute right-full mr-2 -translate-y-1/2 text-[11px]">
                                {number.format(tick)}
                            </span>
                        </div>
                    ))}
                    <div
                        className="bg-muted/45 absolute -top-5 bottom-0 w-px -translate-x-1/2"
                        style={{ left: `${x(at)}%` }}
                    />

                    {drawn.map((line) => (
                        <div
                            key={line.key}
                            className="absolute inset-0"
                            style={{ transform: `translateY(${line.nudge}px)` }}
                        >
                            <svg
                                viewBox={`0 0 100 ${HEIGHT}`}
                                preserveAspectRatio="none"
                                className="h-full w-full overflow-visible"
                            >
                                <path
                                    // A week not logged lifts the pen.
                                    d={line.values
                                        .map((value, i) =>
                                            value === null
                                                ? ''
                                                : `${i > 0 && line.values[i - 1] !== null ? 'L' : 'M'}${x(i)} ${y(value)}`
                                        )
                                        .join('')}
                                    fill="none"
                                    stroke={line.color}
                                    strokeDasharray={line.dash}
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    vectorEffect="non-scaling-stroke"
                                />
                            </svg>
                            {line.values.map((value, i) => {
                                // One with a blank either side has no line to
                                // be seen by.
                                const alone =
                                    (line.values[i - 1] ?? null) === null &&
                                    (line.values[i + 1] ?? null) === null;
                                const dotted =
                                    !split && last < MOST_DOTS ? true : alone;
                                if (value === null || !(dotted || i === at))
                                    return null;
                                return (
                                    <span
                                        key={i}
                                        className={`border-surface absolute -translate-1/2 rounded-full border-2 ${
                                            i === at ? 'size-3' : 'size-2.5'
                                        }`}
                                        style={{
                                            left: `${x(i)}%`,
                                            top: y(value),
                                            backgroundColor: line.color,
                                        }}
                                    />
                                );
                            })}
                        </div>
                    ))}

                    {split &&
                        names.map((name) => (
                            <span
                                key={name.key}
                                className="text-ink absolute left-full ml-[19px] -translate-y-1/2 text-xs font-medium"
                                style={{ top: name.top - over }}
                            >
                                {name.name}
                            </span>
                        ))}
                </div>

                <div
                    aria-hidden
                    className="relative mt-2.5 h-4"
                >
                    {trend.weeks.map(
                        (n, i) =>
                            named(i) && (
                                <span
                                    key={n}
                                    className={`absolute -translate-x-1/2 text-[11px] ${
                                        i === at ? 'text-ink' : 'text-muted'
                                    }`}
                                    style={{ left: `${x(i)}%` }}
                                >
                                    {t(words.short, { n })}
                                </span>
                            )
                    )}
                </div>

                {/* The week picker is a slider laid over the plot, unseen: tap,
                    drag and arrow keys come with it. It runs half a thumb past
                    the plot at each end, so the thumb sits on the week. */}
                <input
                    type="range"
                    min={0}
                    max={last}
                    value={at}
                    onChange={(event) =>
                        setPicked(trend.weeks[Number(event.target.value)])
                    }
                    aria-label={t(words.pick, { name: exercise.name })}
                    aria-valuetext={[
                        t(words.label, { n: week }),
                        ...(split
                            ? said.map((set) => `${set.label} ${set.value}`)
                            : [averageSaid]),
                    ].join(', ')}
                    className="absolute inset-y-0 right-[35px] left-9 h-full cursor-pointer touch-pan-y opacity-0 [&::-moz-range-thumb]:w-4 [&::-webkit-slider-thumb]:w-4"
                />
            </div>

            {/* What the week picked holds. Split, it is the legend too. */}
            <div className="mt-2 flex min-h-11 flex-wrap content-start gap-x-3 gap-y-1 text-[13px]">
                <span className="font-medium">
                    {t(words.label, { n: week })}
                </span>
                {split ? (
                    said.map((set) => (
                        <span
                            key={set.key}
                            className="whitespace-nowrap"
                        >
                            <Swatch {...set.stroke} />
                            <span className="text-muted">{set.label}</span>{' '}
                            {set.value}
                        </span>
                    ))
                ) : (
                    <>
                        <span>{averageSaid}</span>
                        {average && (
                            <span className="text-muted">
                                {t('progress.chart.sets', { n: average.sets })}
                            </span>
                        )}
                    </>
                )}
            </div>

            {/* The whole box is the label, so all of it switches: it
                tints under the pointer, and the thumb gives under a
                press before it slides across. */}
            {canSplit && (
                <label className="group border-line hover:border-muted hover:bg-surface2 relative mt-2.5 flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-md border px-3 text-sm transition-colors select-none">
                    {t('progress.chart.split')}
                    <input
                        type="checkbox"
                        role="switch"
                        checked={split}
                        onChange={(event) => setSplitOn(event.target.checked)}
                        className="peer sr-only"
                    />
                    <span
                        aria-hidden
                        className={`peer-focus-visible:outline-accent relative h-6 w-10 shrink-0 rounded-full transition duration-200 group-active:scale-95 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 motion-reduce:transition-none ${
                            split
                                ? 'bg-ink'
                                : 'bg-muted/70 group-hover:bg-muted'
                        }`}
                    >
                        <span
                            className={`bg-surface absolute top-[3px] left-[3px] h-4.5 w-4.5 rounded-full transition-[translate,width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:w-5.5 motion-reduce:transition-none ${
                                split
                                    ? 'translate-x-4 group-active:translate-x-3'
                                    : ''
                            }`}
                        />
                    </span>
                </label>
            )}
        </div>
    );
}

/** The square that ties a set to its line — striped where the line is, which
    only happens once the colours have run out. */
function Swatch({ color, dash }: ReturnType<typeof strokeOf>) {
    return (
        <span
            aria-hidden
            className="mr-1.5 inline-block size-2.5 rounded-xs"
            style={{
                background: dash
                    ? `repeating-linear-gradient(90deg, ${color} 0 2px, transparent 2px 4px)`
                    : color,
            }}
        />
    );
}
