import { MemberSearch } from '@/components/routine/member-search';
import { findRoutineMember, inviteRoutineMember } from '@/app/actions';
import type { MemberSearchState } from '@/lib/forms';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithLocale } from '../../setup-helpers';
import { useToastStore } from '@/store/toast';

vi.mock('@/app/actions', () => ({
    findRoutineMember: vi.fn(),
    inviteRoutineMember: vi.fn(),
}));

const search = vi.mocked(findRoutineMember);
const add = vi.mocked(inviteRoutineMember);

const ada = { id: 'ada', name: 'Ada', username: 'ada', image: null };

/** Whatever the next search answers with. */
const answers = (state: MemberSearchState) =>
    search.mockResolvedValue(state as never);

beforeEach(() => {
    search.mockReset();
    add.mockReset().mockResolvedValue(undefined);
    answers({ ok: true, found: ada });
});

function setup() {
    renderWithLocale(<MemberSearch routineId="r1" />);
    const field = screen.getByRole('textbox', { name: 'Search people' });
    const button = screen.getByRole('button', { name: 'Search' });
    return { field, button };
}

const look = (email = 'ada@example.com') => {
    const { field, button } = setup();
    fireEvent.change(field, { target: { value: email } });
    fireEvent.click(button);
    return { field, button };
};

describe('MemberSearch', () => {
    // The whole reason it is a button and not a timer: one lookup per ask,
    // never one per keystroke.
    it('searches only when asked, never as you type', async () => {
        const { field, button } = setup();

        fireEvent.change(field, { target: { value: 'ada@example.com' } });
        expect(search).not.toHaveBeenCalled();

        fireEvent.click(button);
        await waitFor(() => expect(search).toHaveBeenCalledTimes(1));
    });

    it('cannot search an empty field', () => {
        const { button } = setup();
        expect(button).toBeDisabled();
    });

    // The answer on screen is already the answer for that address: asking
    // again is a second trip for nothing. A changed address asks again.
    it('does not search again for the address it just searched', async () => {
        answers({ error: 'No account uses that email' });
        const { field } = look('nobody@example.com');
        await screen.findByRole('alert');
        const button = () => screen.getByRole('button', { name: 'Search' });

        fireEvent.change(field, { target: { value: ' Nobody@Example.com ' } });
        fireEvent.click(button());
        expect(search).toHaveBeenCalledTimes(1);

        fireEvent.change(field, { target: { value: 'bob@example.com' } });
        fireEvent.click(button());
        await waitFor(() => expect(search).toHaveBeenCalledTimes(2));
    });

    it('swaps the search for a check once someone is found', async () => {
        look();

        expect(
            await screen.findByRole('img', { name: 'Person found' })
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Search' })
        ).not.toBeInTheDocument();
    });

    // The card is the answer for one address: editing it away puts the card
    // and the check away with it, and typing it back brings both with no
    // second trip to the server.
    it('forgets the find on an edit and gets it back on the same address', async () => {
        const { field } = look();
        await screen.findByRole('img', { name: 'Person found' });

        fireEvent.change(field, { target: { value: 'ada@example.co' } });
        expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
        expect(
            screen.queryByRole('button', { name: 'Add' })
        ).not.toBeInTheDocument();

        fireEvent.change(field, { target: { value: 'ada@example.com' } });
        expect(
            screen.getByRole('img', { name: 'Person found' })
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
        expect(search).toHaveBeenCalledTimes(1);
    });

    it('shows whoever it found, with a way to add them', async () => {
        look();

        expect(await screen.findByText('Ada')).toBeInTheDocument();
        expect(screen.getByText('@ada')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    });

    it('reports an email no account uses', async () => {
        answers({ error: 'No account uses that email' });
        look('nobody@example.com');

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'No account uses that email'
        );
        expect(
            screen.queryByRole('button', { name: 'Add' })
        ).not.toBeInTheDocument();
    });

    // Already in the routine is the one answer that is neither a find nor a
    // mistake: it is said plainly, and there is nothing to press.
    it('says so when the person is already in, and offers no button', async () => {
        answers({ notice: 'Ada is already on this routine' });
        look();

        expect(await screen.findByRole('status')).toHaveTextContent(
            'Ada is already on this routine'
        );
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Add' })
        ).not.toBeInTheDocument();
    });

    it('invites the person it found', async () => {
        look();

        fireEvent.click(await screen.findByRole('button', { name: 'Add' }));

        await waitFor(() => expect(add).toHaveBeenCalledWith('r1', 'ada'));
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Request sent to Ada', kind: 'success' },
            ])
        );
    });

    it('raises the refusal and keeps the card when the invite fails', async () => {
        add.mockResolvedValue({ error: 'You cannot add yourself' });
        look();
        fireEvent.click(await screen.findByRole('button', { name: 'Add' }));

        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'You cannot add yourself', kind: 'error' },
            ])
        );
        expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
    });

    // Once they are standing in the list above, the card has nothing left to
    // say — and pressing Add twice must not read as a second person. The
    // field empties with it, ready for the next address rather than holding
    // the one that is already in.
    it('puts the card away and empties the field once the person is in', async () => {
        const { field } = look();
        fireEvent.click(await screen.findByRole('button', { name: 'Add' }));

        await waitFor(() =>
            expect(
                screen.queryByRole('button', { name: 'Add' })
            ).not.toBeInTheDocument()
        );
        expect(field).toHaveValue('');
    });
});
