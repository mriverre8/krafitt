import type { HistoryDay } from '@/components/history/routine-history';
import { RoutineProgress } from '@/components/history/routine-progress';
import { ModalHost } from '@/components/modal/modal-host';
import { routineStats } from '@/lib/stats';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

const exercise = (id: string, name: string) => ({
    id,
    name,
    sets: [{ repMode: 'range', repMin: 4, repMax: 6, technique: null }],
});

/** Only the squat, second of the second day, has been stuck for three weeks. */
const stuck = { squat: { 0: { weight: 100, reps: 5 } } };
const days: HistoryDay[] = [
    {
        id: 'w1',
        name: 'Push A',
        exercises: [exercise('bench', 'Bench press')],
        weeks: {},
    },
    {
        id: 'w2',
        name: 'Legs',
        exercises: [exercise('curl', 'Leg curl'), exercise('squat', 'Squat')],
        weeks: { 1: stuck, 2: stuck, 3: stuck, 4: stuck },
    },
];

const show = (shown: HistoryDay[]) =>
    render(
        <>
            <RoutineProgress
                days={shown}
                durationWeeks={8}
                cursor={8}
                week={5}
                stats={routineStats(shown, [], 8)}
            />
            <ModalHost />
        </>
    );

const pickSquat = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Stalled' }));
    const dialog = await screen.findByRole('dialog', { name: 'Stalled' });
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(
        within(dialog).getByRole('button', { name: /Squat.*Legs/ })
    );
};

describe('RoutineProgress', () => {
    it('opens the history on the day and exercise picked', async () => {
        show(days);
        expect(
            screen.getByRole('heading', { name: 'Bench press' })
        ).toBeInTheDocument();

        await pickSquat();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(
            screen.getByRole('tab', { selected: true })
        ).toHaveAccessibleName(/^Day 2,/);
        expect(screen.getByRole('tab', { selected: true })).toHaveFocus();
        expect(
            screen.getByRole('heading', { name: 'Squat' })
        ).toBeInTheDocument();
    });

    it('goes back to an exercise picked twice', async () => {
        show(days);
        await pickSquat();
        fireEvent.click(screen.getByRole('tab', { name: /^Day 1,/ }));
        await pickSquat();
        expect(
            screen.getByRole('heading', { name: 'Squat' })
        ).toBeInTheDocument();
    });

    it('has nothing to open while no exercise is stalled', () => {
        show([days[0]]);
        expect(
            screen.queryByRole('button', { name: 'Stalled' })
        ).not.toBeInTheDocument();
    });
});
