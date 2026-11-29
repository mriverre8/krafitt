'use client';

import { useT } from '@/i18n/use-t';
import { menuItemClass } from '@/lib/ui';
import { useShare } from '@/hooks/use-share';
import { toast } from '@/store/toast';
import { Share2 } from 'lucide-react';

/**
 * A row of the options menu, there only while the routine is public: its
 * address handed to the device's share sheet, or to the clipboard where there
 * is none. The menu closes behind it, so a copy says so with a toast rather
 * than by changing a row nobody is looking at any more.
 */
export function ShareRoutineButton({
    name,
    onClick,
}: {
    name: string;
    /** Run before the share, for the menu that has to close behind it. */
    onClick?: () => void;
}) {
    const t = useT();
    const { share } = useShare(name);

    return (
        <button
            type="button"
            onClick={async () => {
                onClick?.();
                if (await share()) toast(t('common.copied'));
            }}
            className={menuItemClass}
        >
            <Share2
                size={14}
                aria-hidden
            />
            {t('common.share')}
        </button>
    );
}
