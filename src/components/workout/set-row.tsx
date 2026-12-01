'use client';

import { useLocale, useT } from '@/i18n/use-t';
import {
    DEFAULT_EFFORT,
    type Effort,
    type PreviousValue,
    type SetValue,
} from '@/lib/progress';
import { REPS, WEIGHT } from '@/lib/constants';
import { isTimed } from '@/lib/reps';
import { inputClass } from '@/lib/ui';
import { EffortMark } from '@/components/workout/effort-mark';
import { EffortSelector } from '@/components/workout/effort-selector';
import { BoxNote } from '@/components/workout/box-note';
import { MinutesHint } from '@/components/workout/minutes-hint';
import { ArrowRight, Check, Layers, LayersPlus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

/** Kilos as typed: digits and one decimal point, a comma read as the point —
    it is what a Spanish or Catalan decimal keypad offers — and no more digits
    either side of it than `WEIGHT` allows. Text boxes rather than number ones,
    as in the editor: a number box takes a minus sign. */
function kilos(value: string) {
    const [whole, ...decimals] = value
        .replace(/,/g, '.')
        .replace(/[^\d.]/g, '')
        .split('.');
    const kept = whole.slice(0, WEIGHT.digits);
    return decimals.length
        ? `${kept}.${decimals.join('').slice(0, WEIGHT.decimals)}`
        : kept;
}

export function SetRow({
    setIndex,
    label,
    name,
    sub,
    repMode = 'range',
    enabled,
    live = false,
    saved,
    previous,
    onSave,
}: {
    setIndex: number;
    /** What this set is called on screen — `3`, or `DS` for a drop set. The
        index still says where it is in the exercise, which is what gets logged. */
    label?: string;
    /** The same, but unique inside the exercise (`DS1`, `DS2`): what the field
        labels are worded from, since two of them must never share a name. */
    name?: string;
    /** A drop or rest-pause set: it hangs off the row above it. */
    sub?: boolean;
    /** How the set counts: a timed set asks for seconds instead of reps. */
    repMode?: string;
    enabled: boolean;
    /** The one set the whole day is waiting on: it wears the highlighter.
        Other sets can be open too (each exercise has its next one), but only
        one is "now". */
    live?: boolean;
    saved?: SetValue;
    previous?: PreviousValue;
    onSave: (weight: number, reps: number, effort: Effort) => void;
}) {
    const t = useT();
    const shown = label ?? String(setIndex + 1);
    const number = name ?? shown;

    const [draft, setDraft] = useState<{ weight: string; reps: string } | null>(
        null
    );
    const weight = draft?.weight ?? (saved ? String(saved.weight) : '');
    const reps = draft?.reps ?? (saved ? String(saved.reps) : '');

    // The set is banked in two presses. The first one asks how it went, in the
    // place the reps were typed — the row never grows a column for a question
    // that is only worth asking once the set is over. The second one banks it.
    const [asking, setAsking] = useState(false);
    const [picked, setPicked] = useState<Effort | null>(null);
    // Banked here, now — not loaded banked. Only then does the stamp land.
    const [banked, setBanked] = useState(false);

    const parsedWeight = Number(weight);
    const parsedReps = Number.parseInt(reps, 10);
    const ready =
        enabled &&
        weight.trim() !== '' &&
        reps.trim() !== '' &&
        Number.isFinite(parsedWeight) &&
        parsedWeight >= WEIGHT.min &&
        // Past this the server throws rather than answering, so the set is
        // never sent: the button just stays off, like for a blank field.
        parsedWeight <= WEIGHT.max &&
        parsedReps > 0;
    const edited =
        !saved || saved.weight !== parsedWeight || saved.reps !== parsedReps;
    // A mark only ever describes the numbers it was banked with. Edit those
    // and the old answer is about a set that no longer exists, so the question
    // opens where it opens for a set that was never banked at all.
    const effort =
        picked ?? (edited ? DEFAULT_EFFORT : (saved?.effort ?? DEFAULT_EFFORT));
    const changed = edited || (saved?.effort ?? DEFAULT_EFFORT) !== effort;
    // Banked and untouched since. The question being up does not undo that: a
    // set reopened only to look at its mark is still the set that was banked.
    const done = !!saved && !changed;

    // What this set gained or lost on the last time it came round, once it is
    // banked. Bodyweight on either side has no kilos to compare.
    const locale = useLocale();
    const signed = new Intl.NumberFormat(locale, {
        signDisplay: 'exceptZero',
        maximumFractionDigits: 2,
    });
    const weightDelta =
        done && saved && previous && saved.weight !== 0 && previous.weight !== 0
            ? saved.weight - previous.weight
            : 0;
    const repsDelta =
        done && saved && previous && !isTimed(repMode)
            ? saved.reps - previous.reps
            : 0;

    const drop = useCallback(() => {
        setAsking(false);
        setPicked(null);
    }, []);

    const row = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (!asking) return;
        const outside = (event: MouseEvent) => {
            if (!row.current?.contains(event.target as Node)) drop();
        };
        document.addEventListener('mousedown', outside);
        return () => document.removeEventListener('mousedown', outside);
    }, [asking, drop]);

    const Icon = done ? Check : asking ? ArrowRight : LayersPlus;

    function press() {
        if (!asking) return setAsking(true);
        onSave(parsedWeight, parsedReps, effort);
        setBanked(true);
        // The boxes show what was banked, not what was typed: `6.` goes as 6.
        setDraft({ weight: String(parsedWeight), reps: String(parsedReps) });
        drop();
    }

    return (
        <div
            ref={row}
            onKeyDown={(event) => {
                if (event.key === 'Escape' && asking) drop();
            }}
            data-live={live && enabled && !done ? '' : undefined}
            className={`set-row -mx-2 flex items-center gap-2.5 rounded-lg px-2 py-1.5 md:gap-3 ${
                live && enabled && !done ? 'set-live' : ''
            }`}
        >
            <span
                className={`figure grid h-9 w-8 shrink-0 place-items-center rounded-md md:w-10 ${sub ? 'text-sm' : 'text-xl'} ${
                    done
                        ? 'text-muted'
                        : enabled
                          ? live
                              ? 'bg-mark text-on-mark'
                              : 'text-ink'
                          : 'text-muted'
                }`}
            >
                <span className="sr-only">{t('today.set', { n: number })}</span>
                <span aria-hidden>{shown}</span>
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-2">
                {asking ? (
                    <EffortSelector
                        name={number}
                        value={effort}
                        onChange={setPicked}
                    />
                ) : (
                    <>
                        <div className="note-box relative w-full min-w-0">
                            <input
                                type="text"
                                inputMode="decimal"
                                placeholder={`${previous?.weight ?? ''} ${t(
                                    'today.kg'
                                )}`.trim()}
                                aria-label={t('today.weightLabel', {
                                    n: number,
                                })}
                                disabled={!enabled}
                                value={weight}
                                onChange={(event) =>
                                    setDraft({
                                        weight: kilos(event.target.value),
                                        reps,
                                    })
                                }
                                className={`${inputClass} figure h-12 text-center text-lg ${
                                    enabled && !done ? 'bg-surface!' : ''
                                }`}
                            />
                            {weight !== '' && Number(weight) === 0 ? (
                                <BoxNote>{t('today.bodyweight')}</BoxNote>
                            ) : (
                                weightDelta !== 0 && (
                                    <BoxNote
                                        tone={weightDelta > 0 ? 'up' : 'down'}
                                    >
                                        {`${signed.format(weightDelta)} ${t('today.kg')}`}
                                    </BoxNote>
                                )
                            )}
                            {/* Last time in pencil, under the number being
                                written in ink: the placeholder said it while
                                the box was empty, and typing must not take it
                                away. */}
                            {!done &&
                                weight !== '' &&
                                Number(weight) !== 0 &&
                                previous && (
                                    <BoxNote>
                                        {t('today.was', {
                                            value:
                                                previous.weight === 0
                                                    ? t('today.bodyweight')
                                                    : `${previous.weight} ${t('today.kg')}`,
                                        })}
                                    </BoxNote>
                                )}
                        </div>
                        <div className="note-box relative w-full min-w-0">
                            <input
                                type="text"
                                inputMode="numeric"
                                placeholder={`${previous?.reps ?? ''} ${t(
                                    isTimed(repMode)
                                        ? 'today.seconds'
                                        : 'today.reps'
                                )}`.trim()}
                                aria-label={t(
                                    isTimed(repMode)
                                        ? 'today.secondsLabel'
                                        : 'today.repsLabel',
                                    { n: number }
                                )}
                                disabled={!enabled}
                                value={reps}
                                onChange={(event) =>
                                    setDraft({
                                        weight,
                                        reps: event.target.value
                                            .replace(/\D/g, '')
                                            .slice(0, REPS.digits),
                                    })
                                }
                                className={`${inputClass} figure h-12 text-center text-lg ${
                                    enabled && !done ? 'bg-surface!' : ''
                                }`}
                            />
                            {isTimed(repMode) && <MinutesHint seconds={reps} />}
                            {repsDelta !== 0 && (
                                <BoxNote tone={repsDelta > 0 ? 'up' : 'down'}>
                                    {signed
                                        .format(repsDelta)
                                        .replace(/\d+/, (n) =>
                                            t('today.setPlanFixed', {
                                                reps: Number(n),
                                            })
                                        )}
                                </BoxNote>
                            )}
                            {!done &&
                                !isTimed(repMode) &&
                                reps !== '' &&
                                previous && (
                                    <BoxNote>
                                        {t('today.was', {
                                            value: t('today.setPlanFixed', {
                                                reps: previous.reps,
                                            }),
                                        })}
                                    </BoxNote>
                                )}
                            {done && saved?.effort ? (
                                <EffortMark
                                    effort={saved.effort}
                                    landing={banked}
                                />
                            ) : !reps && previous?.effort ? (
                                <EffortMark
                                    effort={previous.effort}
                                    faint
                                />
                            ) : null}
                        </div>
                    </>
                )}
            </div>
            <button
                type="button"
                disabled={!ready || (asking && !changed)}
                onClick={press}
                aria-label={t(
                    asking ? 'today.confirmLabel' : 'today.saveLabel',
                    { n: number }
                )}
                data-done={done}
                className={`lift relative grid h-12 w-12 shrink-0 place-items-center rounded-md disabled:pointer-events-none ${
                    enabled ? '' : 'opacity-30'
                } ${
                    done
                        ? 'border-line bg-surface2 text-done-ink border'
                        : 'charged bg-ink text-bg hover:bg-ink/85 disabled:bg-surface2 disabled:text-muted'
                }`}
            >
                <Icon
                    size={20}
                    aria-hidden
                />
                {done && !asking && (
                    <Layers
                        size={11}
                        aria-hidden
                        className="absolute right-0.5 bottom-0.5 opacity-70"
                    />
                )}
            </button>
        </div>
    );
}
