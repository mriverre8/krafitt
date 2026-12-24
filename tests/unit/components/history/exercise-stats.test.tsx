import { ExerciseStats } from '@/components/history/exercise-stats';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

const exercise = {
    id: 'e1',
    name: 'Bench press',
    sets: [{ repMode: 'range' }],
};

const week = (weight: number, reps: number) => ({
    e1: { 0: { weight, reps } },
});

describe('ExerciseStats', () => {
    it('shows the best set and the estimated max', () => {
        render(
            <ExerciseStats
                exercise={exercise}
                weeks={{ 1: week(100, 5), 2: week(110, 5) }}
            />
        );
        expect(screen.getByText('110×5')).toBeInTheDocument();
        expect(screen.getByText('+10% since week one')).toBeInTheDocument();
        expect(screen.queryByText(/Stalled/)).not.toBeInTheDocument();
    });

    it('shows a best set at 0 kg as bodyweight', () => {
        render(
            <ExerciseStats
                exercise={exercise}
                weeks={{ 1: week(0, 10), 2: week(0, 12) }}
            />
        );
        expect(screen.getByText('BW×12')).toBeInTheDocument();
        // No kilos on the bar, no max to estimate from them.
        expect(screen.queryByText(/estimated/i)).not.toBeInTheDocument();
    });

    it('flags an exercise that has not moved in three weeks', () => {
        render(
            <ExerciseStats
                exercise={exercise}
                weeks={{
                    1: week(100, 5),
                    2: week(100, 5),
                    3: week(100, 4),
                    4: week(100, 4),
                }}
            />
        );
        expect(screen.getByText('Stalled · 3 weeks')).toBeInTheDocument();
    });

    it('draws nothing before anything is logged', () => {
        const { container } = render(
            <ExerciseStats
                exercise={exercise}
                weeks={{}}
            />
        );
        expect(container).toBeEmptyDOMElement();
    });
});
