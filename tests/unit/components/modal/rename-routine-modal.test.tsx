import { RenameRoutineModal } from '@/components/modal/rename-routine-modal';
import type { FormState } from '@/lib/forms';
import { useToastStore } from '@/store/toast';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const toasts = () =>
    useToastStore.getState().toasts.map(({ message, kind }) => [message, kind]);

/** The modal as adding a day opens it, filled in and sent. */
function send(answer: FormState) {
    const onClose = vi.fn();
    render(
        <RenameRoutineModal
            name=""
            rename={async () => answer}
            title="Add day"
            label="Day name"
            confirmLabel="Add"
            note="It will go private"
            onClose={onClose}
        />
    );
    fireEvent.change(screen.getByLabelText('Day name'), {
        target: { value: 'Legs' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    return onClose;
}

describe('RenameRoutineModal', () => {
    it('closes and says what else the action did', async () => {
        const onClose = send({ ok: true, notice: 'Now private' });

        await waitFor(() =>
            expect(toasts()).toEqual([['Now private', 'notice']])
        );
        expect(onClose).toHaveBeenCalled();
    });

    it('says beforehand what else sending it will do', () => {
        send({});

        expect(screen.getByLabelText('Day name')).toHaveAccessibleDescription(
            'It will go private'
        );
    });

    it('stays open with the error when it is refused', async () => {
        const onClose = send({ error: 'Too long' });

        expect(await screen.findByText('Too long')).toBeInTheDocument();
        expect(onClose).not.toHaveBeenCalled();
        expect(toasts()).toEqual([]);
    });
});
