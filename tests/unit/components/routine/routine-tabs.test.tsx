import { RequestsTab, RoutineTabs } from '@/components/routine/routine-tabs';
import { fireEvent, render, screen } from '@testing-library/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Next keeps `useSearchParams` in step with the native history API; the test
// stands in for that by listening to the same `replaceState`.
const { listeners } = vi.hoisted(() => ({ listeners: new Set<() => void>() }));
vi.mock('next/navigation', async () => {
    const { useSyncExternalStore } = await import('react');
    return {
        useSearchParams: () =>
            new URLSearchParams(
                useSyncExternalStore(
                    (listener) => {
                        listeners.add(listener);
                        return () => listeners.delete(listener);
                    },
                    () => window.location.search
                )
            ),
    };
});

const replaceState = window.history.replaceState.bind(window.history);

beforeEach(() => {
    replaceState(null, '', '/routines');
    vi.spyOn(window.history, 'replaceState').mockImplementation((...args) => {
        replaceState(...args);
        act(() => listeners.forEach((listener) => listener()));
    });
});
afterEach(() => vi.restoreAllMocks());

const tabs = (requests?: number) =>
    render(
        <RoutineTabs
            requests={requests}
            mine={<p>own list</p>}
            shared={<p>shared list</p>}
        />
    );

const expectShared = () => {
    expect(
        screen.getByRole('heading', { name: 'Shared with me' })
    ).toBeInTheDocument();
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(
        'Shared with me'
    );
    expect(screen.getByText('shared list')).toBeVisible();
    expect(screen.getByText('own list')).not.toBeVisible();
};

const expectMine = () => {
    expect(
        screen.getByRole('heading', { name: 'Routines' })
    ).toBeInTheDocument();
    expect(screen.getByText('own list')).toBeVisible();
    expect(screen.getByText('shared list')).not.toBeVisible();
};

describe('RoutineTabs', () => {
    it('swaps the title and the list in place, and keeps the tab in the URL', () => {
        tabs();
        expectMine();

        fireEvent.click(screen.getByRole('tab', { name: 'Shared with me' }));
        expectShared();
        expect(window.location.search).toBe('?tab=shared');

        fireEvent.click(screen.getByRole('tab', { name: 'My routines' }));
        expectMine();
        expect(window.location.search).toBe('');
    });

    it('opens on the tab the URL asks for', () => {
        replaceState(null, '', '/routines?tab=shared');
        tabs();
        expectShared();
    });

    it('moves between tabs with the keyboard', () => {
        tabs();
        fireEvent.keyDown(screen.getByRole('tab', { selected: true }), {
            key: 'ArrowRight',
        });
        expectShared();
        expect(screen.getByRole('tab', { selected: true })).toHaveFocus();

        fireEvent.keyDown(screen.getByRole('tab', { selected: true }), {
            key: 'Home',
        });
        expectMine();
    });

    it('has no requests link while nothing is waiting', () => {
        tabs(0);
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    // On a phone only the icon and the count show, so the link carries its
    // whole name for whoever cannot see it.
    it('shows the requests link with its count once something is waiting', () => {
        tabs(3);

        const link = screen.getByRole('link', { name: 'Requests (3)' });
        expect(link).toHaveAttribute('href', '/routines/requests');
        expect(link).toHaveTextContent('3');
    });
});

describe('RequestsTab', () => {
    // Workouts have an inbox of their own.
    it('opens the inbox of its own section', () => {
        render(
            <RequestsTab
                count={2}
                section="/workouts"
            />
        );
        expect(screen.getByRole('link')).toHaveAttribute(
            'href',
            '/workouts/requests'
        );
    });

    it('draws nothing while nothing is waiting', () => {
        const { container } = render(<RequestsTab count={0} />);
        expect(container).toBeEmptyDOMElement();
    });
});
