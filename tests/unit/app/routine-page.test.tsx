import { renderWithLocale } from '../setup-helpers';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', async (actual) => ({
    ...(await actual()),
    useRouter: () => ({ push: () => {}, back: () => {}, replace: () => {} }),
    useSearchParams: () => new URLSearchParams(),
    usePathname: () => '/routines/r1',
}));
vi.mock('@/i18n/server', async () => {
    const { createT, dictionaries } = await import('@/i18n/config');
    return { getT: async () => createT(dictionaries.en) };
});
vi.mock('@/lib/auth', () => ({ currentUser: async () => ({ id: 'u1' }) }));
vi.mock('@/components/routine/routine-days', () => ({
    RoutineDays: ({ hidesIncomplete }: { hidesIncomplete: boolean }) => (
        <p>{hidesIncomplete ? 'warns' : 'nothing to say'}</p>
    ),
}));
// Only bound and handed down: nothing here runs one.
vi.mock('@/app/actions', () => {
    const action = () => {};
    return {
        addWorkoutTo: action,
        deactivateRoutine: action,
        deleteRoutine: action,
        deleteWorkout: action,
        duplicateRoutine: action,
        findRecipient: action,
        removeRoutineMember: action,
        renameRoutine: action,
        renameWorkout: action,
        reorderWorkouts: action,
        saveExercises: action,
        saveRoutine: action,
        sendRoutine: action,
        setActiveRoutine: action,
        setRoutineDuration: action,
        setRoutineVisibility: action,
    };
});

const squat = {
    id: 'e1',
    name: 'Squat',
    order: 0,
    archived: false,
    preview: false,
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
};
const complete = [{ id: 'd1', name: 'Legs', order: 0, exercises: [squat] }];
const incomplete = [{ id: 'd1', name: 'Legs', order: 0, exercises: [] }];

let routine: Record<string, unknown>;
let member = false;

vi.mock('@/lib/queries', () => ({
    routineDetail: async () => routine,
    isMember: async () => member,
    retiredExerciseNames: async () => ({}),
}));

async function renderPage(extra: Record<string, unknown>) {
    routine = {
        id: 'r1',
        name: 'Strength',
        kind: 'routine',
        creatorId: 'u2',
        creator: { name: 'Ada', username: 'ada', image: null },
        isPublic: true,
        isActive: false,
        cursor: 0,
        durationWeeks: 4,
        workouts: complete,
        _count: { sessions: 0, members: 0 },
        ...extra,
    };
    const { default: RoutinePage } = await import('@/app/routines/[id]/page');
    const ui = await RoutinePage({
        params: Promise.resolve({ id: 'r1' }),
    } as never);
    renderWithLocale(ui as React.ReactElement);
}

describe('who may open a routine', () => {
    beforeEach(() => {
        member = false;
    });

    it('opens a complete public one to anyone', async () => {
        await renderPage({});

        expect(screen.getByText('Strength')).toBeInTheDocument();
    });

    it.each([
        ['a private one', { isPublic: false }],
        ['an incomplete public one', { workouts: incomplete }],
    ])('hides %s from a stranger', async (_, extra) => {
        await expect(renderPage(extra)).rejects.toThrow(
            'NEXT_HTTP_ERROR_FALLBACK'
        );
    });

    it('opens an incomplete one to its members and its owner', async () => {
        member = true;
        await renderPage({ workouts: incomplete, isPublic: false });
        expect(screen.getByText('Strength')).toBeInTheDocument();

        member = false;
        await renderPage({ workouts: incomplete, creatorId: 'u1' });
        expect(screen.getAllByText('Strength')).toHaveLength(2);
    });
});

describe('making a routine public or private', () => {
    const openOptions = () =>
        fireEvent.click(screen.getByRole('button', { name: 'Options' }));

    it('offers to publish a complete one', async () => {
        await renderPage({ creatorId: 'u1', isPublic: false });
        openOptions();

        expect(screen.getByText('Make public')).toBeInTheDocument();
    });

    it('does not offer to publish an incomplete one', async () => {
        await renderPage({
            creatorId: 'u1',
            isPublic: false,
            workouts: incomplete,
        });
        openOptions();

        // The rest of the menu is there.
        expect(screen.getByText('Rename routine')).toBeInTheDocument();
        expect(screen.queryByText('Make public')).not.toBeInTheDocument();
    });

    it('still lets an incomplete one left public be hidden', async () => {
        await renderPage({ creatorId: 'u1', workouts: incomplete });
        openOptions();

        expect(screen.getByText('Make private')).toBeInTheDocument();
    });
});

describe('an edit that would hide the routine', () => {
    it.each([
        ['a public routine', {}, 'warns'],
        ['a private one', { isPublic: false }, 'nothing to say'],
        // The server refuses to leave it incomplete at all.
        ['the active one', { isActive: true }, 'nothing to say'],
    ])('is warned about on %s', async (_, extra, says) => {
        await renderPage({ creatorId: 'u1', ...extra });

        expect(screen.getByText(says)).toBeInTheDocument();
    });
});
