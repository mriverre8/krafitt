'use client';

import { useModalStore } from '@/store/modal';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

const modals = {
    confirm: dynamic(() =>
        import('./confirm-modal').then((m) => m.ConfirmModal)
    ),
    duration: dynamic(() =>
        import('./duration-modal').then((m) => m.DurationModal)
    ),
    logSet: dynamic(() => import('./log-set-modal').then((m) => m.LogSetModal)),
    pickDay: dynamic(() =>
        import('./pick-day-modal').then((m) => m.PickDayModal)
    ),
    rename: dynamic(() =>
        import('./rename-routine-modal').then((m) => m.RenameRoutineModal)
    ),
    reorderDays: dynamic(() =>
        import('./reorder-days-modal').then((m) => m.ReorderDaysModal)
    ),
    send: dynamic(() =>
        import('./send-routine-modal').then((m) => m.SendRoutineModal)
    ),
    settings: dynamic(() =>
        import('./settings-modal').then((m) => m.SettingsModal)
    ),
    stalled: dynamic(() =>
        import('./stalled-modal').then((m) => m.StalledModal)
    ),
};

export function ModalHost() {
    const open = useModalStore((s) => s.open);
    const close = useModalStore((s) => s.close);

    if (!open) return null;

    const Modal = modals[open.kind] as ComponentType<
        typeof open.props & { onClose: () => void }
    >;

    return (
        <Modal
            {...open.props}
            onClose={close}
        />
    );
}
