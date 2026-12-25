import { renderWithLocale } from '../setup-helpers';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/** What the person made public, as the query hands it over. */
let plans: { id: string }[] = [];

const squat = {
    name: 'Squat',
    preview: false,
    sets: [
        {
            repMode: 'range',
            repMin: 8,
            repMax: 10,
            kind: 'normal',
            value: null,
        },
    ],
};
const plan = (name: string, extra: Record<string, unknown> = {}) => ({
    id: name,
    name,
    kind: 'routine',
    durationWeeks: 4,
    cursor: 0,
    isActive: false,
    isPublic: true,
    workouts: [{ exercises: [squat] }],
    _count: { workouts: 1 },
    ...extra,
});
const workout = (name: string, extra: Record<string, unknown> = {}) =>
    plan(name, { kind: 'workout', durationWeeks: null, ...extra });

vi.mock('next/navigation', async (importOriginal) => ({
    ...(await importOriginal<typeof import('next/navigation')>()),
    redirect: vi.fn(),
    notFound: vi.fn(),
}));
vi.mock('@/i18n/server', async () => {
    const { createT, dictionaries } = await import('@/i18n/config');
    return { getT: async () => createT(dictionaries.en) };
});
vi.mock('@/lib/auth', () => ({
    currentUser: async () => ({ id: 'viewer' }),
}));
vi.mock('@/lib/queries', () => ({
    isFollowing: async () => false,
    profileUser: async () => ({
        id: 'viewer',
        name: 'Alex',
        username: 'athlete',
        image: null,
        _count: { followers: 2, following: 3 },
    }),
    countPublicPlans: async () => plans.length,
    publicPlansOf: async (
        _: string,
        { skip, take }: { skip: number; take: number }
    ) => plans.slice(skip, skip + take),
    trainingDays: async () => [],
}));
vi.mock('@/components/ui/avatar', () => ({
    Avatar: ({ name }: { name: string }) => <div>{name}</div>,
}));
vi.mock('@/components/profile/share-profile-button', () => ({
    ShareProfileButton: () => null,
}));
vi.mock('@/components/profile/follow-button', () => ({
    FollowButton: () => null,
}));
vi.mock('@/components/profile/training-year', () => ({
    TrainingYear: () => null,
}));

async function renderPage(id = 'viewer', page?: string) {
    const { default: ProfilePage } = await import('@/app/profile/[id]/page');
    const ui = await ProfilePage({
        params: Promise.resolve({ id }),
        searchParams: Promise.resolve({ page }),
    });
    renderWithLocale(ui as React.ReactElement);
}

describe('the profile header', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        plans = [];
    });

    it('shows the username without a member-since date', async () => {
        await renderPage();

        expect(screen.getByText('@athlete')).toBeInTheDocument();
        expect(screen.queryByText(/member since/i)).not.toBeInTheDocument();
    });
});

describe('the public plans on a profile', () => {
    beforeEach(() => {
        plans = [];
    });

    it('draws no block at all without any', async () => {
        await renderPage();

        expect(screen.queryByText(/public routines/i)).not.toBeInTheDocument();
        expect(screen.queryByText(/active routine/i)).not.toBeInTheDocument();
    });

    it('lists routines and workouts together, whatever their status', async () => {
        plans = [
            plan('Pending'),
            workout('Legs'),
            plan('Active', { isActive: true, cursor: 1 }),
            plan('Finished', { cursor: 4 }),
        ];
        await renderPage();

        expect(
            screen.getByText('Public routines and workouts')
        ).toBeInTheDocument();
        expect(
            screen
                .getAllByRole('link')
                .map((link) => link.getAttribute('href'))
                .filter((href) => !href?.startsWith('/profile'))
        ).toEqual([
            '/routines/Pending',
            '/workouts/Legs',
            '/routines/Active',
            '/routines/Finished',
        ]);
    });

    it('shows only the plans of the page asked for', async () => {
        plans = Array.from({ length: 12 }, (_, i) => plan(`Plan ${i + 1}`));
        await renderPage('viewer', '2');

        expect(screen.getByText('Plan 11')).toBeInTheDocument();
        expect(screen.getByText('Plan 12')).toBeInTheDocument();
        expect(screen.queryByText('Plan 1')).not.toBeInTheDocument();
    });

    // Public from before an incomplete plan was taken back to private.
    it.each([
        ['on the shelf', {}],
        ['active', { isActive: true }],
        ['finished', { cursor: 4 }],
    ])('leaves an incomplete one out, %s, block and all', async (_, extra) => {
        plans = [plan('Half', { workouts: [{ exercises: [] }], ...extra })];
        await renderPage();

        expect(screen.queryByText('Half')).not.toBeInTheDocument();
        expect(screen.queryByText(/public routines/i)).not.toBeInTheDocument();
    });

    it.each(['viewer', 'someone'])(
        'says what each plan is and never how it is going, to %s',
        async (id) => {
            plans = [
                plan('Strength', { isActive: true, cursor: 1 }),
                workout('Legs', { cursor: 3 }),
            ];
            await renderPage(id);

            expect(screen.getByText('4 weeks · 1 day')).toBeInTheDocument();
            expect(screen.getByText('1 exercise')).toBeInTheDocument();
            expect(
                screen.getByRole('link', { name: /Strength.*Routine$/ })
            ).toBeInTheDocument();
            expect(
                screen.getByRole('link', { name: /Legs.*Workout$/ })
            ).toBeInTheDocument();
            expect(screen.queryByText('In progress')).not.toBeInTheDocument();
            expect(screen.queryByText('1/4 days')).not.toBeInTheDocument();
            expect(screen.queryByText(/sessions/)).not.toBeInTheDocument();
        }
    );
});
