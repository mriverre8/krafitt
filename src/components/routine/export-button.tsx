'use client';

import { useT } from '@/i18n/use-t';
import { showModal } from '@/store/modal';
import { FileSpreadsheet } from 'lucide-react';

/**
 * Exporting asks first: the sheet takes a moment to build and lands as a file
 * on someone's disk, so the link is stopped on the way out and only the answer
 * follows it. Still a real link, so it can be opened or saved by hand.
 */
export function ExportButton({
    href,
    className,
    iconSize = 14,
    onClick,
}: {
    href: string;
    className: string;
    iconSize?: number;
    /** The dropdown's close, where this sits in a menu. */
    onClick?: () => void;
}) {
    const t = useT();

    return (
        <a
            href={href}
            download
            onClick={(event) => {
                event.preventDefault();
                onClick?.();
                showModal('confirm', {
                    title: t('routine.export'),
                    message: t('routine.exportConfirm'),
                    confirmLabel: t('routine.export'),
                    danger: false,
                    // A fresh link rather than this one: the menu it sits in is
                    // gone by the time the question is answered.
                    onConfirm: () => {
                        const link = document.createElement('a');
                        link.href = href;
                        link.download = '';
                        link.click();
                    },
                });
            }}
            className={className}
        >
            <FileSpreadsheet
                size={iconSize}
                aria-hidden
            />
            {t('routine.export')}
        </a>
    );
}
