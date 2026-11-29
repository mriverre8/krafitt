import { ShareRoutineButton } from '@/components/routine/share-routine-button';
import { useToastStore } from '@/store/toast';
import { renderWithLocale, withNavigator } from '../../setup-helpers';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const button = () => screen.getByRole('button', { name: 'Share' });
const copied = () =>
    useToastStore.getState().toasts.map((toast) => toast.message);

beforeEach(() => {
    useToastStore.setState({ toasts: [] });
    renderWithLocale(<ShareRoutineButton name="Strength" />);
});

describe('ShareRoutineButton', () => {
    it('hands the routine to the system share sheet where there is one', async () => {
        const share = vi.fn(async () => {});
        withNavigator({ share, writeText: vi.fn(async () => {}) });

        fireEvent.click(button());

        await waitFor(() =>
            expect(share).toHaveBeenCalledWith({
                title: 'Strength',
                url: window.location.href,
            })
        );
        // The sheet is the confirmation: nothing was copied, so nothing says so.
        expect(copied()).toEqual([]);
    });

    it('falls back to the clipboard where there is no sheet', async () => {
        const writeText = vi.fn(async () => {});
        withNavigator({ writeText });

        fireEvent.click(button());

        await waitFor(() =>
            expect(writeText).toHaveBeenCalledWith(window.location.href)
        );
        // The menu closes behind the row, so the toast is what says it copied.
        await waitFor(() => expect(copied()).toEqual(['Link copied']));
    });

    // A sheet the user dismissed, or a clipboard the browser refused, must not
    // claim a link went somewhere it never went.
    it('claims nothing when the share is refused', async () => {
        withNavigator({
            share: async () => {
                throw new Error('AbortError');
            },
        });

        fireEvent.click(button());

        await waitFor(() => expect(copied()).toEqual([]));
        expect(button()).toBeInTheDocument();
    });
});
