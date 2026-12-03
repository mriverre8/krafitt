'use client';

import { logPastSet } from '@/app/actions';
import { useT } from '@/i18n/use-t';
import { REPS, WEIGHT } from '@/lib/constants';
import {
    EFFORT_FILL,
    EFFORT_ICON,
    EFFORT_SAID,
    EFFORT_WORD,
} from '@/lib/effort';
import { PERIOD_WORDS, type Period } from '@/lib/period';
import {
    DEFAULT_EFFORT,
    EFFORTS,
    type Effort,
    type PreviousValue,
    type SetValue,
} from '@/lib/progress';
import { formatSeconds, isTimed } from '@/lib/reps';
import { ghostClass, inputClass, labelClass, primaryClass } from '@/lib/ui';
import { kilos } from '@/lib/utils';
import { toast } from '@/store/toast';
import { Modal } from '@/components/modal/modal';
import { FormError } from '@/components/ui/form-error';
import { unstable_rethrow } from 'next/navigation';
import { useId, useState, useTransition, type FormEvent } from 'react';

export type LogSetModalProps = {
    workoutId: string;
    week: number;
    exerciseId: string;
    exerciseName: string;
    /** The set as the plan names it: what is logged against. */
    slot: string;
    /** The set's name, unique in the exercise: `2`, `DS1`. */
    name: string;
    repMode: string;
    /** What the plan asks of the set, as the home screen words it. */
    target: string;
    /** What the set was logged with, when it is being fixed rather than filled. */
    saved?: SetValue;
    /** The last value this set was given before that week, as a guide. */
    previous?: PreviousValue;
    period: Period;
    onClose: () => void;
};

/**
 * Filling in or fixing, from the history, a set of a week that is over. A
 * form of its own rather than the home screen's row: nobody is mid-set here,
 * so the three answers sit side by side — the bar, the reps or seconds, and
 * how it felt — and one save sends them to `logPastSet`. The page refreshes
 * itself once it is in, since the action revalidates it.
 */
export function LogSetModal({
    workoutId,
    week,
    exerciseId,
    exerciseName,
    slot,
    name,
    repMode,
    target,
    saved,
    previous,
    period,
    onClose,
}: LogSetModalProps) {
    const t = useT();
    const id = useId();
    const timed = isTimed(repMode);
    const [weight, setWeight] = useState(saved ? String(saved.weight) : '');
    const [reps, setReps] = useState(saved ? String(saved.reps) : '');
    const [effort, setEffort] = useState<Effort>(
        saved?.effort ?? DEFAULT_EFFORT
    );
    const [error, setError] = useState<string>();
    const [pending, startTransition] = useTransition();

    const parsedWeight = Number(weight);
    const parsedReps = Number.parseInt(reps, 10);
    const valid =
        weight.trim() !== '' &&
        Number.isFinite(parsedWeight) &&
        parsedWeight >= WEIGHT.min &&
        parsedWeight <= WEIGHT.max &&
        parsedReps > 0 &&
        parsedReps <= REPS.max;
    // A fix that changes nothing has nothing to save.
    const changed =
        !saved ||
        saved.weight !== parsedWeight ||
        saved.reps !== parsedReps ||
        (saved.effort ?? DEFAULT_EFFORT) !== effort;

    // What each box reads back under it: a number that means something else
    // (0 kg, 90 seconds), or else what the set was given the time before —
    // said as the session before, so a fix never reads it as the cell's own
    // old value.
    const lastTime = (value: string) => t('progress.lastTime', { value });
    const weightNote =
        weight !== '' && parsedWeight === 0
            ? t('today.bodyweight')
            : previous &&
              lastTime(
                  previous.weight === 0
                      ? t('today.bodyweight')
                      : `${previous.weight} ${t('today.kg')}`
              );
    const repsNote =
        timed && parsedReps >= 60
            ? formatSeconds(parsedReps, t)
            : previous &&
              lastTime(
                  timed
                      ? formatSeconds(previous.reps, t)
                      : `${previous.reps} ${t('today.reps')}`
              );

    function save(event: FormEvent) {
        event.preventDefault();
        if (!valid || !changed || pending) return;
        setError(undefined);
        startTransition(async () => {
            try {
                const result = await logPastSet(
                    workoutId,
                    week,
                    exerciseId,
                    slot,
                    parsedWeight,
                    parsedReps,
                    effort
                );
                if (result?.error) return setError(result.error);
                toast(t(saved ? 'toast.setUpdated' : 'toast.setLogged'));
                onClose();
            } catch (cause) {
                unstable_rethrow(cause);
                setError(t('today.genericError'));
            }
        });
    }

    return (
        <Modal
            title={exerciseName}
            onClose={onClose}
        >
            <form
                onSubmit={save}
                className="space-y-5"
            >
                <p className="text-muted -mt-2 text-sm md:text-base">
                    <span className="text-ink font-semibold">
                        {t('progress.logPastDetail', {
                            when: t(PERIOD_WORDS[period].label, { n: week }),
                            set: t('progress.setLabel', { n: name }),
                        })}
                    </span>
                    {` · ${target}`}
                </p>

                <div className="grid grid-cols-2 gap-3">
                    <NumberField
                        id={`${id}-weight`}
                        label={t('progress.fieldWeight')}
                        unit={t('today.kg')}
                        inputMode="decimal"
                        enterKeyHint="next"
                        autoFocus
                        value={weight}
                        placeholder={previous ? String(previous.weight) : ''}
                        onChange={(value) => setWeight(kilos(value))}
                        note={weightNote}
                    />
                    <NumberField
                        id={`${id}-reps`}
                        label={t(
                            timed
                                ? 'progress.fieldSeconds'
                                : 'progress.fieldReps'
                        )}
                        unit={t(timed ? 'today.seconds' : 'today.reps')}
                        inputMode="numeric"
                        enterKeyHint="done"
                        value={reps}
                        placeholder={previous ? String(previous.reps) : ''}
                        onChange={(value) =>
                            setReps(
                                value.replace(/\D/g, '').slice(0, REPS.digits)
                            )
                        }
                        note={repsNote}
                    />
                </div>

                <fieldset className="space-y-1.5">
                    <legend className={`${labelClass} mb-1.5`}>
                        {t('progress.fieldEffort')}
                    </legend>
                    {/* Native radios under the tiles: arrow keys move the
                        answer, and the picked one wears its colour. */}
                    <div className="border-line divide-line bg-surface2 grid grid-cols-4 divide-x overflow-hidden rounded-md border">
                        {EFFORTS.map((option) => {
                            const Icon = EFFORT_ICON[option];
                            return (
                                <label
                                    key={option}
                                    className="relative cursor-pointer"
                                >
                                    <input
                                        type="radio"
                                        name={`${id}-effort`}
                                        value={option}
                                        checked={effort === option}
                                        onChange={() => setEffort(option)}
                                        className="peer sr-only"
                                    />
                                    <span className="sr-only">
                                        {t(EFFORT_SAID[option])}
                                    </span>
                                    <span
                                        aria-hidden
                                        className={`peer-focus-visible:outline-accent flex h-14 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-4 sm:h-12 sm:flex-row sm:gap-1.5 sm:text-sm ${
                                            effort === option
                                                ? EFFORT_FILL[option]
                                                : 'text-muted hover:bg-surface hover:text-ink'
                                        }`}
                                    >
                                        <Icon
                                            size={16}
                                            strokeWidth={2.5}
                                        />
                                        {t(EFFORT_WORD[option])}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                </fieldset>

                <FormError message={error} />

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className={ghostClass}
                    >
                        {t('common.cancel')}
                    </button>
                    <button
                        type="submit"
                        disabled={!valid || !changed || pending}
                        className={`${primaryClass} py-2.5 text-sm`}
                    >
                        {t('common.save')}
                    </button>
                </div>
            </form>
        </Modal>
    );
}

/** One number of the set: a widened label over a 48px box in figure type,
    its unit in pencil at the end, and a pencil note under it. The note keeps
    its line when empty, so the two boxes never shift as one of them speaks. */
function NumberField({
    id,
    label,
    unit,
    note,
    onChange,
    ...input
}: {
    id: string;
    label: string;
    unit: string;
    note?: string | false;
    value: string;
    placeholder: string;
    inputMode: 'decimal' | 'numeric';
    enterKeyHint: 'next' | 'done';
    autoFocus?: boolean;
    onChange: (value: string) => void;
}) {
    return (
        <div className="min-w-0 space-y-1.5">
            <label
                htmlFor={id}
                className={`${labelClass} block`}
            >
                {label}
            </label>
            <div className="relative">
                <input
                    id={id}
                    type="text"
                    autoComplete="off"
                    onChange={(event) => onChange(event.target.value)}
                    className={`${inputClass} figure h-12 px-10 text-center text-lg!`}
                    {...input}
                />
                <span
                    aria-hidden
                    className="text-muted pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm"
                >
                    {unit}
                </span>
            </div>
            <p className="text-muted min-h-4 text-xs leading-4">{note}</p>
        </div>
    );
}
