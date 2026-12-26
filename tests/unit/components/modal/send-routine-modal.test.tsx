import { SendRoutineModal } from '@/components/modal/send-routine-modal';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithLocale } from '../../setup-helpers';
import { useToastStore } from '@/store/toast';

const find = vi.fn();
const send = vi.fn();
const onClose = vi.fn();

const ada = { id: 'ada', name: 'Ada', username: 'ada', image: null };
const adan = { id: 'adan', name: 'Adan', username: 'adan', image: null };

beforeEach(() => {
    vi.clearAllMocks();
    useToastStore.setState({ toasts: [] });
    find.mockResolvedValue({ found: [ada] });
    send.mockResolvedValue(undefined);
});

function setup() {
    renderWithLocale(
        <SendRoutineModal
            find={find}
            send={send}
            onClose={onClose}
        />
    );
    const field = screen.getByRole('textbox', { name: "User's account" });
    const sendButton = screen.getByRole('button', { name: 'Send routine' });
    const type = (value: string) =>
        fireEvent.change(field, { target: { value } });
    const search = () =>
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    return { field, sendButton, type, search };
}

/** Someone in the results, and the same someone once on the list to send to. */
const result = (username: string) =>
    screen.findByRole('button', {
        name: new RegExp(`^(?!Remove).*@${username}$`),
    });
const recipient = (username: string) =>
    screen.queryByRole('button', { name: `Remove @${username}` });

describe('SendRoutineModal', () => {
    it('cannot search an empty field, nor send before anyone is found', () => {
        const { sendButton } = setup();

        expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
        expect(sendButton).toBeDisabled();
    });

    it('shows who was found, and sends to nobody until they are pressed', async () => {
        const { sendButton, type, search } = setup();
        type('@Ada');
        search();

        const found = await result('ada');
        expect(sendButton).toBeDisabled();

        fireEvent.click(found);
        expect(recipient('ada')).toBeInTheDocument();
        expect(found).not.toBeInTheDocument();
        expect(sendButton).toBeEnabled();
        expect(find).toHaveBeenCalledWith('ada');
    });

    // Whoever was found is remembered with their username: editing it away
    // drops them, and typing it again is the same answer with no second trip.
    it('forgets the find on an edit and gets it back on the same username', async () => {
        const { sendButton, type, search } = setup();
        type('ada');
        search();
        await result('ada');

        type('ad');
        expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
        expect(sendButton).toBeDisabled();
        expect(screen.queryByText('Ada')).not.toBeInTheDocument();

        type('ada');
        expect(await result('ada')).toBeInTheDocument();
        expect(find).toHaveBeenCalledTimes(1);
    });

    it('reports a search nobody matches', async () => {
        find.mockResolvedValue({ error: 'Nobody matches that' });
        const { sendButton, type, search } = setup();
        type('nobody');
        search();

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Nobody matches that'
        );
        expect(sendButton).toBeDisabled();
    });

    it('says so when the search fails, and keeps the list', async () => {
        const { type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));

        find.mockRejectedValue(new Error('offline'));
        type('bob');
        search();
        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Something went wrong'
        );
        expect(recipient('ada')).toBeInTheDocument();
    });

    it('says nothing of a search the field has moved on from', async () => {
        let answer!: (value: { error: string }) => void;
        find.mockReturnValue(new Promise((resolve) => (answer = resolve)));
        const { type, search } = setup();
        type('nobody');
        search();
        type('ada');
        answer({ error: 'Nobody matches that' });

        // The search is over once it can be asked again.
        await waitFor(() =>
            expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled()
        );
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('sends to the person found, with the member choice, and closes', async () => {
        const { sendButton, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));

        fireEvent.click(
            screen.getByRole('checkbox', {
                name: 'Add me as a member of their copy',
            })
        );
        fireEvent.click(sendButton);

        await waitFor(() => expect(onClose).toHaveBeenCalled());
        expect(send).toHaveBeenCalledWith(['ada'], true);
        expect(useToastStore.getState().toasts).toMatchObject([
            { message: 'Routine sent to Ada', kind: 'success' },
        ]);
    });

    it('gathers people across searches and sends to all of them', async () => {
        const { sendButton, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));

        // Already on the list, so only the other one is offered.
        find.mockResolvedValue({ found: [ada, adan] });
        type('ad');
        search();
        fireEvent.click(await result('adan'));
        expect(recipient('ada')).toBeInTheDocument();
        expect(screen.getByText('Send to (2 of 5)')).toBeInTheDocument();

        fireEvent.click(sendButton);
        await waitFor(() =>
            expect(send).toHaveBeenCalledWith(['ada', 'adan'], false)
        );
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Routine sent to 2 people' },
            ])
        );
    });

    it('takes someone off the list and offers them again', async () => {
        const { sendButton, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));

        fireEvent.click(recipient('ada')!);
        expect(recipient('ada')).not.toBeInTheDocument();
        expect(await result('ada')).toBeInTheDocument();
        expect(sendButton).toBeDisabled();
    });

    // The pressed button goes away with the move, and would take the focus.
    it('gives the keyboard its place back after each pick', async () => {
        const { field, type, search } = setup();
        type('ada');
        search();
        const found = await result('ada');
        found.focus();
        fireEvent.click(found);
        expect(field).toHaveFocus();

        recipient('ada')!.focus();
        fireEvent.click(recipient('ada')!);
        expect(field).toHaveFocus();
    });

    it('leaves the focus alone on a tap', async () => {
        const { field, type, search } = setup();
        type('ada');
        search();
        const found = await result('ada');
        found.focus();
        fireEvent.click(found, { detail: 1 });
        expect(field).not.toHaveFocus();
    });

    it('takes no more people than can be sent to at once', async () => {
        const crowd = Array.from({ length: 6 }, (_, i) => ({
            ...ada,
            id: `u${i}`,
            username: `user${i}`,
        }));
        find.mockResolvedValue({ found: crowd });
        const { type, search } = setup();
        type('user');
        search();
        for (const { username } of crowd.slice(0, 5))
            fireEvent.click(await result(username));

        expect(screen.getByText('Send to (5 of 5)')).toBeInTheDocument();
        expect(await result('user5')).toBeDisabled();
    });

    it('takes whoever is gone off the list, ready to send again', async () => {
        find.mockResolvedValue({ found: [ada, adan] });
        send.mockResolvedValue({ error: 'Someone is gone', gone: ['ada'] });
        const { sendButton, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));
        fireEvent.click(await result('adan'));
        fireEvent.click(sendButton);

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Someone is gone'
        );
        expect(recipient('ada')).not.toBeInTheDocument();
        expect(recipient('adan')).toBeInTheDocument();
        // Nor offered again among the results.
        expect(screen.queryByText('@ada')).not.toBeInTheDocument();
        // The error shows a moment before the send is over.
        await waitFor(() => expect(sendButton).toBeEnabled());
    });

    it('stays open with the error when the send is refused', async () => {
        send.mockResolvedValue({ error: 'That routine is not complete' });
        const { sendButton, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'));
        fireEvent.click(sendButton);

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'That routine is not complete'
        );
        expect(onClose).not.toHaveBeenCalled();
        expect(useToastStore.getState().toasts).toEqual([]);
    });

    // The pressed button is disabled meanwhile, and would lose the focus.
    it('gives the keyboard its place back when the send is refused', async () => {
        send.mockResolvedValue({ error: 'That routine is not complete' });
        const { field, sendButton, type, search } = setup();
        type('ada');
        search();
        fireEvent.click(await result('ada'), { detail: 1 });
        sendButton.focus();
        fireEvent.click(sendButton);

        await screen.findByRole('alert');
        expect(field).toHaveFocus();
    });
});

describe('SendRoutineModal, for a workout', () => {
    // A workout has no people: there is no joining its copy to offer.
    it('sends without the member choice', async () => {
        renderWithLocale(
            <SendRoutineModal
                find={find}
                send={send}
                kind="workout"
                onClose={onClose}
            />
        );
        expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

        fireEvent.change(
            screen.getByRole('textbox', { name: "User's account" }),
            { target: { value: 'ada' } }
        );
        fireEvent.click(screen.getByRole('button', { name: 'Search' }));
        fireEvent.click(await result('ada'));
        fireEvent.click(screen.getByRole('button', { name: 'Send workout' }));

        await waitFor(() => expect(send).toHaveBeenCalledWith(['ada'], false));
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Workout sent to Ada' },
            ])
        );
    });
});
