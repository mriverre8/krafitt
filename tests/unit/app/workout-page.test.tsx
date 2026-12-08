import { renderWithLocale } from '../setup-helpers';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// A server component, so the page is called for its tree and rendered here:
// its own data comes from the queries, and what it leans on outside them —
// the locale, the router under the back button — is stood in for.
vi.mock('next/navigation', async (actual) => ({
    ...(await actual()),
    useRouter: () => ({ push: () => {}, back: () => {}, replace: () => {} }),
    useSearchParams: () => new URLSearchParams(),
    usePathname: () => '/workouts/w1',
}));
vi.mock('@/i18n/server', async () => {
    const { createT, dictionaries } = await import('@/i18n/config');
    return { getT: async () => createT(dictionaries.en) };
});
vi.mock('@/lib/auth', () => ({ currentUser: async () => ({ id: 'u1' }) }));
// The editor is a page of its own to test; here it would only drown the
// column the page draws above it.
vi.mock('@/components/workout/workout-editor', () => ({
    WorkoutEditor: () => null,
}));
vi.mock('@/app/actions', () => ({
    deleteRoutine: () => {},
    duplicateRoutine: () => {},
    findRecipient: () => {},
    renameRoutine: () => {},
    saveExercises: () => {},
    saveRoutine: () => {},
    sendRoutine: () => {},
    setRoutineVisibility: () => {},
    startWorkout: () => {},
}));

const day = {
    id: 'd1',
    name: 'Legs',
    exercises: [
        {
            id: 'e1',
            name: 'Squat',
            order: 0,
            archived: false,
            sets: [
                {
                    id: 's1',
                    order: 0,
                    repMode: 'range',
                    repMin: 8,
                    repMax: 10,
                    kind: 'normal',
                    value: null,
                    technique: null,
                },
            ],
        },
    ],
};

const workout = {
    id: 'w1',
    name: 'Leg day',
    kind: 'workout',
    creatorId: 'u1',
    creator: { name: 'Me', username: 'me', image: null },
    isPublic: false,
    isActive: false,
    cursor: 0,
    durationWeeks: null,
    workouts: [day],
    _count: { workouts: 1, sessions: 0, members: 0 },
};

const state = { isActive: false, cursor: 0 };
/** The sets of the time under way. */
let logged: unknown[] = [];
const leaveDoneWorkout = vi.fn();

vi.mock('@/lib/queries', () => ({
    routineDetail: async () => ({ ...workout, ...state }),
    retiredExerciseNames: async () => ({}),
    sessionLogs: async () => logged,
    activeRoutine: async () => null,
    leaveDoneWorkout: (...args: unknown[]) => leaveDoneWorkout(...args),
}));

async function renderPage() {
    const { default: WorkoutPage } = await import('@/app/workouts/[id]/page');
    const ui = await WorkoutPage({
        params: Promise.resolve({ id: 'w1' }),
    } as never);
    renderWithLocale(ui as React.ReactElement);
}

beforeEach(() => {
    state.isActive = false;
    state.cursor = 0;
    logged = [];
    leaveDoneWorkout.mockReset();
});

describe('the column of moves on a workout page', () => {
    it('offers the way into editing and the way to start', async () => {
        await renderPage();

        expect(screen.getByText('Edit')).toBeInTheDocument();
        expect(screen.getByText('Start workout')).toBeInTheDocument();
        // Nothing has been logged, so there is no log to open.
        expect(screen.queryByText('History')).not.toBeInTheDocument();
    });

    // Opening the edit leaves one button where the three were: the Done that
    // closes it, in the slot Edit was in.
    it('turns the edit button into the Done that closes it', async () => {
        state.cursor = 2;
        await renderPage();
        fireEvent.click(screen.getByText('Edit'));

        expect(screen.getByText('Done')).toBeInTheDocument();
        expect(screen.queryByText('Start workout')).not.toBeInTheDocument();
        expect(screen.queryByText('History')).not.toBeInTheDocument();
    });

    // A workout is edited between one time and the next, never while it is
    // being done — and a time under way says so by offering its end.
    it('drops editing while the workout is under way', async () => {
        state.isActive = true;
        await renderPage();

        expect(screen.queryByText('Edit')).not.toBeInTheDocument();
        expect(screen.queryByText('Start workout')).not.toBeInTheDocument();
        // Nothing logged yet: ending it now calls it off.
        expect(screen.getByText('Cancel workout')).toBeInTheDocument();
        expect(screen.getByText('History')).toBeInTheDocument();
        expect(leaveDoneWorkout).not.toHaveBeenCalled();
    });

    // Done in full on the home screen and opened here before that was read
    // again: the time is over here too, rather than left under way and closed
    // to editing.
    it('ends a time done in full when it is opened', async () => {
        state.isActive = true;
        state.cursor = 2;
        logged = [
            {
                exerciseId: 'e1',
                slot: '1',
                weight: 100,
                reps: 8,
                effort: 'normal',
            },
        ];
        await renderPage();

        expect(leaveDoneWorkout).toHaveBeenCalledWith('w1', 2);
        expect(screen.getByText('Edit')).toBeInTheDocument();
        expect(screen.getByText('Start workout')).toBeInTheDocument();
        expect(screen.getByText(/3 sessions/)).toBeInTheDocument();
    });
});
