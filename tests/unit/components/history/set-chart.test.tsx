import { ExerciseStats } from '@/components/history/exercise-stats';
import { chartTicks } from '@/components/history/set-chart';
import type { Logs } from '@/lib/progress';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

const exercise = {
    id: 'e1',
    name: 'Bench press',
    sets: [{ repMode: 'range' }, { repMode: 'range' }],
};

const weeks: Record<number, Logs> = {
    1: { e1: { 0: { weight: 60, reps: 8 }, 1: { weight: 50, reps: 10 } } },
    3: { e1: { 0: { weight: 70, reps: 6 } } },
};

const show = (sets = exercise.sets, logs = weeks) =>
    render(
        <ExerciseStats
            exercise={{ ...exercise, sets }}
            weeks={logs}
        />
    );

describe('SetChart', () => {
    it('opens on the average of the last week, over the sets it logged', () => {
        show();
        expect(screen.getByText('Average weight by week (kg)')).toBeVisible();
        expect(screen.getByText('70 kg × 6')).toBeVisible();
        expect(screen.getByText('1 set')).toBeVisible();
    });

    it('reads the week picked, a blank one included', () => {
        show();
        const slider = screen.getByRole('slider');
        fireEvent.change(slider, { target: { value: '0' } });
        expect(screen.getByText('55 kg × 9')).toBeVisible();
        expect(screen.getByText('2 sets')).toBeVisible();
        fireEvent.change(slider, { target: { value: '1' } });
        expect(slider).toHaveAttribute('aria-valuetext', 'Week 2, Not logged');
    });

    it('splits into a line per set', () => {
        const { container } = show();
        expect(container.querySelectorAll('path')).toHaveLength(1);
        const toggle = screen.getByRole('switch', { name: 'Split by set' });
        fireEvent.click(toggle);
        expect(toggle).toBeChecked();
        expect(container.querySelectorAll('path')).toHaveLength(2);
        expect(screen.getByRole('slider')).toHaveAttribute(
            'aria-valuetext',
            'Week 3, Set 1 70×6, Set 2 —'
        );
    });

    it('switches from its label too', () => {
        show();
        fireEvent.click(screen.getByText('Split by set'));
        expect(screen.getByRole('switch')).toBeChecked();
        expect(
            screen.getByText('Weight of each set by week (kg)')
        ).toBeVisible();
    });

    it('lifts the pen over a week not logged', () => {
        const { container } = show();
        const path = container.querySelector('path')!.getAttribute('d')!;
        expect(path.match(/M/g)).toHaveLength(2);
        expect(path).not.toContain('L');
    });

    it('has nothing to split with a single set', () => {
        show([{ repMode: 'range' }]);
        expect(screen.getByRole('slider')).toBeInTheDocument();
        expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    });

    it('draws nothing off a single week', () => {
        show(exercise.sets, { 1: weeks[1] });
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    });
});

describe('chartTicks', () => {
    it('goes round what was logged, not from zero', () => {
        expect(chartTicks([55, 70])).toEqual([55, 60, 65, 70]);
        expect(chartTicks([61.25, 62.5])).toEqual([61, 62, 63]);
    });

    it('leaves room round a load that never moved', () => {
        expect(chartTicks([60, 60])).toEqual([59, 60, 61]);
        expect(chartTicks([0, 0])).toEqual([0, 1]);
    });

    it('keeps to five ticks however far the load went', () => {
        for (const max of [3, 7, 40, 333, 1000])
            expect(chartTicks([0.5, max]).length).toBeLessThanOrEqual(5);
    });
});
