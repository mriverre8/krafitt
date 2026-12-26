import { MemberSearch } from '@/components/routine/member-search';
import { findRoutineMember, inviteRoutineMembers } from '@/app/actions';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithLocale } from '../../setup-helpers';
import { useToastStore } from '@/store/toast';

vi.mock('@/app/actions', () => ({
    findRoutineMember: vi.fn(),
    inviteRoutineMembers: vi.fn(),
}));

const find = vi.mocked(findRoutineMember);
const invite = vi.mocked(inviteRoutineMembers);

const ada = { id: 'ada', name: 'Ada', username: 'ada', image: null };
const adan = { id: 'adan', name: 'Adan', username: 'adan', image: null };

beforeEach(() => {
    useToastStore.setState({ toasts: [] });
    find.mockReset().mockResolvedValue({ found: [ada] });
    invite.mockReset().mockResolvedValue(undefined);
});

function setup() {
    renderWithLocale(<MemberSearch routineId="r1" />);
    const field = screen.getByRole('textbox', { name: 'Search people' });
    const add = screen.getByRole('button', { name: 'Add' });
    const type = (value: string) =>
        fireEvent.change(field, { target: { value } });
    const search = () =>
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    return { field, add, type, search };
}

/** Someone in the results, and the same someone once on the list to add. */
const result = (username: string) =>
    screen.findByRole('button', {
        name: new RegExp(`^(?!Remove).*@${username}$`),
    });
const chosen = (username: string) =>
    screen.queryByRole('button', { name: `Remove @${username}` });

// What it shares with sending a routine is under test in
// `send-routine-modal.test.tsx`.
describe('MemberSearch', () => {
    // The whole reason it is a button and not a timer: one lookup per ask,
    // never one per keystroke.
    it('searches only when asked, never as you type', async () => {
        const { type, search } = setup();
        type('ada');
        expect(find).not.toHaveBeenCalled();

        search();
        await result('ada');
        expect(find).toHaveBeenCalledExactlyOnceWith('r1', 'ada');
    });

    // On a page of its own it must not raise the phone's keyboard on arrival.
    it('does not take the focus on arrival', () => {
        expect(setup().field).not.toHaveFocus();
    });

    // Shown rather than left out, so nobody wonders why the search misses them;
    // there is nothing to press.
    it('marks who is already in or invited, with nothing to press', async () => {
        find.mockResolvedValue({
            found: [
                { ...ada, standing: 'member' },
                { ...adan, standing: 'invited' },
            ],
        });
        const { type, search } = setup();
        type('ad');
        search();

        expect(await screen.findByText('Member')).toBeInTheDocument();
        expect(screen.getByText('Pending')).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: /@/ })
        ).not.toBeInTheDocument();
    });

    // Their invitation can be taken back in the list above, with the search
    // still on screen: asking again has to find them free to add.
    it('searches again for the same username', async () => {
        find.mockResolvedValue({ found: [{ ...ada, standing: 'invited' }] });
        const { type, search } = setup();
        type('ada');
        search();
        await screen.findByText('Pending');

        find.mockResolvedValue({ found: [ada] });
        search();
        expect(await result('ada')).toBeInTheDocument();
        expect(screen.queryByText('Pending')).not.toBeInTheDocument();
    });

    it('asks nobody until told to, and then everyone at once', async () => {
        const { field, add, type, search } = setup();
        expect(add).toBeDisabled();
        type('ada');
        search();
        fireEvent.click(await result('ada'));

        find.mockResolvedValue({ found: [ada, adan] });
        type('ad');
        search();
        fireEvent.click(await result('adan'));
        expect(screen.getByText('People to add (2 of 5)')).toBeInTheDocument();
        expect(invite).not.toHaveBeenCalled();

        fireEvent.click(add);
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Request sent to 2 people', kind: 'success' },
            ])
        );
        expect(invite).toHaveBeenCalledExactlyOnceWith('r1', ['ada', 'adan']);

        // They stand in the list above by now: ready for the next search.
        expect(field).toHaveValue('');
        expect(chosen('ada')).not.toBeInTheDocument();
        expect(chosen('adan')).not.toBeInTheDocument();
        expect(add).toBeDisabled();
    });

    it('names the person when it is only one', async () => {
        const { add, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));
        fireEvent.click(add);

        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Request sent to Ada' },
            ])
        );
    });

    it('keeps the next name, typed while the invite is on its way', async () => {
        let done!: () => void;
        invite.mockReturnValue(new Promise((resolve) => (done = resolve)));
        const { field, add, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));
        fireEvent.click(add);
        type('bob');
        done();

        await waitFor(() => expect(chosen('ada')).not.toBeInTheDocument());
        expect(field).toHaveValue('bob');
    });

    // The button is disabled by then. A tap is left alone: focusing would
    // raise the phone's keyboard.
    it.each([
        ['the keyboard', 0, true],
        ['a tap', 1, false],
    ])(
        'puts the focus back on the field only from the keyboard (%s)',
        async (_, detail, focused) => {
            const { field, add, type, search } = setup();
            type('ada');
            search();
            fireEvent.click(await result('ada'), { detail: 1 });
            fireEvent.click(add, { detail });

            await waitFor(() => expect(field).toHaveValue(''));
            expect(document.activeElement === field).toBe(focused);
        }
    );

    it.each([
        ['is refused', async () => ({ error: 'Not now' }), 'Not now'],
        [
            'fails',
            async () => {
                throw new Error('down');
            },
            'Something went wrong',
        ],
    ])('keeps the list when the invite %s', async (_, answer, message) => {
        invite.mockImplementation(answer);
        const { add, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));
        fireEvent.click(add);

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(chosen('ada')).toBeInTheDocument();
        expect(useToastStore.getState().toasts).toEqual([]);
    });
});
