import { LogSetModal } from '@/components/modal/log-set-modal';
import type { LogSetModalProps } from '@/components/modal/log-set-modal';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { withToasts } from '../../setup-helpers';

const logPastSet = vi.fn();
vi.mock('@/app/actions', () => ({
    logPastSet: (...args: unknown[]) => logPastSet(...args),
}));

beforeEach(() => logPastSet.mockReset());

const modal = (props: Partial<LogSetModalProps> = {}) => {
    const onClose = vi.fn();
    render(
        withToasts(
            <LogSetModal
                workoutId="d1"
                week={2}
                exerciseId="e1"
                exerciseName="Bench press"
                slot="2"
                name="2"
                repMode="range"
                target="8-10 reps"
                period="week"
                onClose={onClose}
                {...props}
            />
        )
    );
    return onClose;
};

const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });

const save = () => screen.getByRole('button', { name: 'Save' });

describe('LogSetModal', () => {
    it('says which day and set it fills in', () => {
        modal();
        expect(
            screen.getByRole('heading', { name: 'Bench press' })
        ).toBeInTheDocument();
        expect(screen.getByText('Week 2 · Set 2')).toBeInTheDocument();
    });

    // Three answers side by side: the bar, the reps, and how it felt.
    it('asks for weight, reps and effort, each on its own', () => {
        modal();
        expect(screen.getByLabelText('Weight')).toBeInTheDocument();
        expect(screen.getByLabelText('Reps')).toBeInTheDocument();
        expect(screen.getAllByRole('radio')).toHaveLength(4);
        // Nothing marked is a normal set, as on the home screen.
        expect(screen.getByRole('radio', { name: 'As planned' })).toBeChecked();
    });

    it('asks for seconds on a timed set', () => {
        modal({ repMode: 'time' });
        expect(screen.getByLabelText('Seconds')).toBeInTheDocument();
    });

    it('saves only once both numbers are in', () => {
        modal();
        expect(save()).toBeDisabled();
        type('Weight', '60');
        expect(save()).toBeDisabled();
        type('Reps', '9');
        expect(save()).toBeEnabled();
    });

    it('logs the set against its slot, with the effort picked, and closes', async () => {
        logPastSet.mockResolvedValue(undefined);
        const onClose = modal();
        type('Weight', '62,5');
        type('Reps', '9');
        fireEvent.click(screen.getByRole('radio', { name: 'Went to failure' }));
        fireEvent.click(save());

        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(logPastSet).toHaveBeenCalledWith(
            'd1',
            2,
            'e1',
            '2',
            62.5,
            9,
            'fail'
        );
        expect(await screen.findByText('Set logged')).toBeInTheDocument();
    });

    // A fix opens on what was logged, and has nothing to save until it changes.
    it('opens a logged set with its numbers, to be fixed', async () => {
        logPastSet.mockResolvedValue(undefined);
        const onClose = modal({
            saved: { weight: 55, reps: 10, effort: 'hard' },
        });
        expect(screen.getByLabelText('Weight')).toHaveValue('55');
        expect(screen.getByLabelText('Reps')).toHaveValue('10');
        expect(
            screen.getByRole('radio', { name: 'Really tough' })
        ).toBeChecked();
        expect(save()).toBeDisabled();

        fireEvent.click(
            screen.getByRole('radio', { name: 'Had more in the tank' })
        );
        fireEvent.click(save());
        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(logPastSet).toHaveBeenCalledWith(
            'd1',
            2,
            'e1',
            '2',
            55,
            10,
            'easy'
        );
        expect(await screen.findByText('Set updated')).toBeInTheDocument();
    });

    it('reads last time under each box', () => {
        modal({ previous: { weight: 60, reps: 8, week: 1 } });
        expect(screen.getByText('Last session: 60 kg')).toBeInTheDocument();
        expect(screen.getByText('Last session: 8 reps')).toBeInTheDocument();
    });

    it('stays open and says why when it is refused', async () => {
        logPastSet.mockResolvedValue({
            error: 'That day cannot be trained now',
        });
        const onClose = modal();
        type('Weight', '60');
        type('Reps', '9');
        fireEvent.click(save());
        expect(await screen.findByRole('alert')).toHaveTextContent(
            'That day cannot be trained now'
        );
        expect(onClose).not.toHaveBeenCalled();
    });
});
