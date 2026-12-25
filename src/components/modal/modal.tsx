'use client';

import { useT } from '@/i18n/use-t';
import { iconButtonClass } from '@/lib/ui';
import { X } from 'lucide-react';
import {
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';

export function Modal({
    title,
    onClose,
    children,
}: {
    title: string;
    onClose: () => void;
    children: ReactNode;
}) {
    const t = useT();
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    const [open, setOpen] = useState(false);

    // Nothing inside a closed dialog takes focus, so what the modal holds is
    // mounted once it is open: a field's `autoFocus` then lands on the field
    // instead of leaving it on the close button.
    useLayoutEffect(() => {
        const dialog = ref.current;
        dialog?.showModal();
        setOpen(dialog?.open ?? false);
    }, []);

    return (
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                onClose();
            }}
            onClick={(event) => {
                if (event.target === ref.current) onClose();
            }}
            className="border-line bg-surface text-ink shadow-lift m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border p-0 backdrop:bg-[#0c0e11]/55 backdrop:backdrop-blur-[2px]"
        >
            <div className="space-y-5 p-6">
                <div className="flex items-start justify-between gap-4">
                    <h2
                        id={titleId}
                        className="display text-ink text-4xl"
                    >
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t('common.close')}
                        className={`${iconButtonClass} -mt-1.5 -mr-1.5`}
                    >
                        <X
                            size={18}
                            aria-hidden
                        />
                    </button>
                </div>
                {open && children}
            </div>
        </dialog>
    );
}
