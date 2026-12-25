'use client';

import { NAME_MAX, WEEKS } from '@/lib/constants';
import type { FormAction } from '@/lib/forms';
import { ghostClass, inputClass, labelClass, primaryClass } from '@/lib/ui';
import { useT } from '@/i18n/use-t';
import { Infinity as InfinityIcon, Plus } from 'lucide-react';
import { FormError } from '@/components/ui/form-error';
import { useActionState, useState } from 'react';

export function CreateRoutineForm({ action }: { action: FormAction }) {
    const t = useT();
    const [state, formAction, pending] = useActionState(action, {});
    const [openEnded, setOpenEnded] = useState(false);
    const [name, setName] = useState('');
    const [weeks, setWeeks] = useState('');

    const typedWeeks = Number(weeks);
    const valid =
        name.trim() !== '' &&
        (openEnded ||
            (weeks !== '' &&
                typedWeeks >= WEEKS.min &&
                typedWeeks <= WEEKS.max));

    return (
        <form
            action={formAction}
            className="border-line bg-surface shadow-sheet space-y-4 rounded-lg border p-5"
        >
            <h2 className="display text-4xl">{t('routines.newTitle')}</h2>
            <input
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                aria-label={t('routines.nameLabel')}
                placeholder={t('routines.namePlaceholder')}
                required
                maxLength={NAME_MAX}
                className={inputClass}
            />
            <fieldset>
                <legend className={`${labelClass} mb-1`}>
                    {t('routines.durationTitle')}
                </legend>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        aria-pressed={openEnded}
                        onClick={() => setOpenEnded(true)}
                        className={`${ghostClass} inline-flex shrink-0 items-center gap-1.5 ${
                            openEnded
                                ? 'border-ink! bg-mark! text-on-mark!'
                                : ''
                        }`}
                    >
                        <InfinityIcon
                            size={14}
                            aria-hidden
                        />
                        {t('routines.openEnded')}
                    </button>
                    <button
                        type="button"
                        aria-pressed={!openEnded}
                        onClick={() => setOpenEnded(false)}
                        className={`${ghostClass} shrink-0 ${
                            openEnded ? '' : 'border-accent! text-accent!'
                        }`}
                    >
                        {t('routines.fixed')}
                    </button>
                    <input
                        name="durationWeeks"
                        type="number"
                        inputMode="numeric"
                        aria-label={t('routines.duration')}
                        placeholder={t('routines.durationPlaceholder', {
                            min: WEEKS.min,
                            max: WEEKS.max,
                        })}
                        required={!openEnded}
                        disabled={openEnded}
                        min={WEEKS.min}
                        max={WEEKS.max}
                        value={weeks}
                        onChange={(event) =>
                            setWeeks(event.target.value.slice(0, WEEKS.digits))
                        }
                        className={`${inputClass} w-20 flex-1`}
                    />
                </div>
            </fieldset>
            <input
                type="hidden"
                name="indefinite"
                value={openEnded ? 'on' : ''}
            />
            <FormError message={state.error} />
            <button
                type="submit"
                disabled={pending || !valid}
                className={`${primaryClass} flex w-full items-center justify-center gap-2`}
            >
                <Plus
                    size={16}
                    aria-hidden
                />
                {t('routines.create')}
            </button>
        </form>
    );
}
