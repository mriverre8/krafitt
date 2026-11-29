'use client';

import { useT } from '@/i18n/use-t';
import { showModal } from '@/store/modal';
import { FileSpreadsheet } from 'lucide-react';

/**
 * Exporting asks first: a download is a file on someone's disk and the sheet
 * takes a moment to build, so the button opens the confirm modal and only the
 * answer navigates to the export route, which replies with the attachment.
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
        <button
            type="button"
            onClick={() => {
                onClick?.();
                showModal('confirm', {
                    title: t('routine.export'),
                    message: t('routine.exportConfirm'),
                    confirmLabel: t('routine.export'),
                    danger: false,
                    onConfirm: () => {
                        window.location.href = href;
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
        </button>
    );
}
