'use client';

import { useT } from '@/i18n/use-t';
import { NAME_MAX } from '@/lib/constants';
import type { FormAction } from '@/lib/forms';
import { ghostClass, inputClass, primaryClass } from '@/lib/ui';
import { Modal } from '@/components/modal/modal';
import { FormError } from '@/components/ui/form-error';
import { toast } from '@/store/toast';
import { useActionState, useEffect, useId, useState } from 'react';

export type RenameRoutineModalProps = {
    name: string;
    rename: FormAction;
    title: string;
    label: string;
    placeholder?: string;
    confirmLabel?: string;
    /** What sending it will also do, said before it is sent. */
    note?: string;
    /** Said once it has saved and closed. */
    success?: string;
    onClose: () => void;
};

export function RenameRoutineModal({
    name,
    rename,
    title,
    label,
    placeholder,
    confirmLabel,
    note,
    success,
    onClose,
}: RenameRoutineModalProps) {
    const t = useT();
    const [state, formAction, pending] = useActionState(rename, {});
    const [value, setValue] = useState(name);
    const noteId = useId();
    const renamed = value.trim() !== '' && value.trim() !== name;

    useEffect(() => {
        if (!state.ok) return;
        onClose();
        if (success) toast(success);
        if (state.notice) toast(state.notice, 'notice');
    }, [state.ok, state.notice, onClose, success]);

    return (
        <Modal
            title={title}
            onClose={onClose}
        >
            <form
                action={formAction}
                className="space-y-4"
            >
                <input
                    name="name"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    aria-label={label}
                    aria-describedby={note && noteId}
                    placeholder={placeholder}
                    required
                    maxLength={NAME_MAX}
                    autoFocus
                    className={inputClass}
                />
                {note && (
                    <p
                        id={noteId}
                        className="text-muted text-sm"
                    >
                        {note}
                    </p>
                )}
                <FormError message={state.error} />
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
                        disabled={pending || !renamed}
                        className={`${primaryClass} py-2.5 text-sm`}
                    >
                        {confirmLabel ?? t('common.save')}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
