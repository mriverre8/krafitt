import { PlanCard } from '@/components/profile/plan-card';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithLocale } from '../../setup-helpers';

const routine = {
    id: 'p1',
    name: 'Strength',
    kind: 'routine' as const,
    durationWeeks: 4,
    days: 3,
    exercises: 5,
};
const workout = {
    ...routine,
    name: 'Legs',
    kind: 'workout' as const,
    durationWeeks: null,
    days: 1,
};

describe('PlanCard', () => {
    it('makes the whole card one link into the routine', () => {
        render(<PlanCard {...routine} />);
        expect(screen.getByRole('link')).toHaveAttribute(
            'href',
            '/routines/p1'
        );
        expect(screen.getByText('Strength')).toBeInTheDocument();
    });

    it('opens a workout among the workouts', () => {
        render(<PlanCard {...workout} />);
        expect(screen.getByRole('link')).toHaveAttribute(
            'href',
            '/workouts/p1'
        );
    });

    it('measures a routine in weeks and days', () => {
        render(<PlanCard {...routine} />);
        expect(screen.getByText('4 weeks · 3 days')).toBeInTheDocument();
    });

    it('says so when a routine is open-ended', () => {
        render(
            <PlanCard
                {...routine}
                durationWeeks={null}
            />
        );
        expect(screen.getByText('Open-ended · 3 days')).toBeInTheDocument();
    });

    it('measures a workout in exercises', () => {
        render(<PlanCard {...workout} />);
        expect(screen.getByText('5 exercises')).toBeInTheDocument();
        expect(screen.queryByText(/days?$/)).not.toBeInTheDocument();
    });

    it('says which of the two it is', () => {
        const { rerender } = render(<PlanCard {...routine} />);
        expect(screen.getByText('Routine')).toBeInTheDocument();
        expect(screen.queryByText('Workout')).not.toBeInTheDocument();

        rerender(<PlanCard {...workout} />);
        expect(screen.getByText('Workout')).toBeInTheDocument();
        expect(screen.queryByText('Routine')).not.toBeInTheDocument();
    });

    it('speaks the locale it is in', () => {
        renderWithLocale(<PlanCard {...workout} />, 'es');
        expect(screen.getByText('Entrenamiento')).toBeInTheDocument();
        expect(screen.getByText('5 ejercicios')).toBeInTheDocument();
    });
});
