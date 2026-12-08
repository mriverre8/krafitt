import { renderWithLocale } from '../setup-helpers';
import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
    routinesOf: async () => [],
    trainingDays: async () => [],
}));
vi.mock('@/lib/progress', () => ({
    isRoutineFinished: vi.fn(),
    profileRoutines: () => ({ active: null, published: [] }),
}));
vi.mock('@/lib/validate', () => ({
    isRoutineComplete: vi.fn(),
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

async function renderPage() {
    const { default: ProfilePage } = await import('@/app/profile/[id]/page');
    const ui = await ProfilePage({
        params: Promise.resolve({ id: 'viewer' }),
        searchParams: Promise.resolve({}),
    });
    renderWithLocale(ui as React.ReactElement);
}

describe('the profile header', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('shows the username without a member-since date', async () => {
        await renderPage();

        expect(screen.getByText('@athlete')).toBeInTheDocument();
        expect(screen.queryByText(/member since/i)).not.toBeInTheDocument();
    });
});
