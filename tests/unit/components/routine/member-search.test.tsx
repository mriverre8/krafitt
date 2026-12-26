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
const adan = { id: 'adan', name: 'Adan', username: 'adan', image: null };

/** Whatever the next search answers with. */
const answers = (state: MemberSearchState) =>
    search.mockResolvedValue(state as never);

beforeEach(() => {
    search.mockReset();
    add.mockReset().mockResolvedValue(undefined);
    answers({ ok: true, found: [ada] });
});

function setup() {
    renderWithLocale(<MemberSearch routineId="r1" />);
    const field = screen.getByRole('textbox', { name: 'Search people' });
    const button = screen.getByRole('button', { name: 'Search' });
    return { field, button };
}

const look = (username = 'ada') => {
    const { field, button } = setup();
    fireEvent.change(field, { target: { value: username } });
    fireEvent.click(button);
    return { field, button };
};

describe('MemberSearch', () => {
    // The whole reason it is a button and not a timer: one lookup per ask,
    // never one per keystroke.
    it('searches only when asked, never as you type', async () => {
        const { field, button } = setup();

        fireEvent.change(field, { target: { value: 'ada' } });
        expect(search).not.toHaveBeenCalled();

        fireEvent.click(button);
        await waitFor(() => expect(search).toHaveBeenCalledTimes(1));
    });

    it('cannot search an empty field', () => {
        const { button } = setup();
        expect(button).toBeDisabled();
    });

    // Their invitation can be taken back in the list above, with the search
    // still on screen: asking again has to find them free to add.
    it('searches again for the same username', async () => {
        answers({ ok: true, found: [{ ...ada, standing: 'invited' }] });
        const { button } = look();
        await screen.findByText('Pending');

        answers({ ok: true, found: [ada] });
        fireEvent.click(button);
        expect(
            await screen.findByRole('button', { name: /^Add / })
        ).toBeInTheDocument();
        expect(screen.queryByText('Pending')).not.toBeInTheDocument();
    });

    // The list is the answer for one username: editing it away puts the list
    // away with it, and typing it back brings it with no second trip.
    it('forgets the find on an edit and gets it back on the same username', async () => {
        const { field } = look();
        await screen.findByRole('button', { name: /^Add / });

        fireEvent.change(field, { target: { value: 'ad' } });
        expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
        expect(
            screen.queryByRole('button', { name: /^Add / })
        ).not.toBeInTheDocument();

        fireEvent.change(field, { target: { value: 'ada' } });
        expect(
            screen.getByRole('button', { name: /^Add / })
        ).toBeInTheDocument();
        expect(search).toHaveBeenCalledTimes(1);
    });

    it('shows whoever it found, with a way to add them', async () => {
        look();

        expect(await screen.findByText('Ada')).toBeInTheDocument();
        expect(screen.getByText('@ada')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: /^Add / })
        ).toBeInTheDocument();
    });

    it('reports a search nobody matches', async () => {
        answers({ error: 'Nobody matches that' });
        look('nobody');

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Nobody matches that'
        );
        expect(
            screen.queryByRole('button', { name: /^Add / })
        ).not.toBeInTheDocument();
    });

    // Shown rather than left out, so nobody wonders why the search misses them;
    // there is nothing to press.
    it('marks who is already in or invited, with no button', async () => {
        answers({
            ok: true,
            found: [
                { ...ada, standing: 'member' },
                { ...adan, standing: 'invited' },
            ],
        });
        look();

        expect(await screen.findByText('Member')).toBeInTheDocument();
        expect(screen.getByText('Pending')).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: /^Add / })
        ).not.toBeInTheDocument();
    });

    it('lists everyone found and invites the one pressed', async () => {
        answers({ ok: true, found: [ada, adan] });
        look('ad');

        expect(
            await screen.findByRole('button', { name: 'Add Ada @ada' })
        ).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Add Adan @adan' }));
        await waitFor(() => expect(add).toHaveBeenCalledWith('r1', 'adan'));
    });

    it('invites the person it found', async () => {
        look();

        fireEvent.click(await screen.findByRole('button', { name: /^Add / }));

        await waitFor(() => expect(add).toHaveBeenCalledWith('r1', 'ada'));
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Request sent to Ada', kind: 'success' },
            ])
        );
    });

    // Its button is gone by then. A tap is left alone: focusing would raise the
    // phone's keyboard.
    it.each([
        ['the keyboard', 0, true],
        ['a tap', 1, false],
    ])(
        'puts the focus back on the field only from the keyboard (%s)',
        async (_, detail, focused) => {
            const { field } = look();
            fireEvent.click(
                await screen.findByRole('button', { name: /^Add / }),
                {
                    detail,
                }
            );

            await waitFor(() => expect(field).toHaveValue(''));
            expect(document.activeElement === field).toBe(focused);
        }
    );

    it('raises the refusal and keeps the card when the invite fails', async () => {
        add.mockResolvedValue({ error: 'You cannot add yourself' });
        look();
        fireEvent.click(await screen.findByRole('button', { name: /^Add / }));

        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'You cannot add yourself', kind: 'error' },
            ])
        );
        expect(
            screen.getByRole('button', { name: /^Add / })
        ).toBeInTheDocument();
    });

    // Once they are standing in the list above, the card has nothing left to
    // say — and pressing Add twice must not read as a second person. The
    // field empties with it, ready for the next username rather than holding
    // the one that is already in.
    it('puts the card away and empties the field once the person is in', async () => {
        const { field } = look();
        fireEvent.click(await screen.findByRole('button', { name: /^Add / }));

        await waitFor(() =>
            expect(
                screen.queryByRole('button', { name: /^Add / })
            ).not.toBeInTheDocument()
        );
        expect(field).toHaveValue('');
    });
});
