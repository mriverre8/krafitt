import {
    TodayWorkout,
    type TodayWorkoutProps,
} from '@/components/workout/today-workout';
import { useSessionStore } from '@/store/session';
import { useToastStore } from '@/store/toast';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cancelDay, logSet, skipDay, skipWeek, startDay } from '@/app/actions';
import {
    acceptConfirm,
    confirmDialog,
    declineConfirm,
    openConfirm,
    withModals,
} from '../../setup-helpers';

vi.mock('@/app/actions', () => ({
    cancelDay: vi.fn(),
    logSet: vi.fn(),
    skipDay: vi.fn(),
    skipWeek: vi.fn(),
    startDay: vi.fn(),
}));
vi.mock('next/navigation', () => ({
    unstable_rethrow: () => {},
}));

const props: TodayWorkoutProps = {
    routineId: 'r1',
    routineName: 'Strength',
    week: 2,
    totalWeeks: 8,
    workout: {
        id: 'w1',
        name: 'Push A',
        exercises: [
            {
                id: 'e1',
                name: 'Bench press',
                sets: [
                    {
                        repMode: 'range',
                        repMin: 4,
                        repMax: 6,
                        technique: 'Top set',
                    },
                    {
                        repMode: 'range',
                        repMin: 8,
                        repMax: 10,
                        technique: 'Back off',
                    },
                ],
            },
        ],
    },
    day: 1,
    started: true,
    logs: {},
    previous: {},
};

const full = {
    e1: { 0: { weight: 80, reps: 8 }, 1: { weight: 60, reps: 10 } },
};

describe('TodayWorkout', () => {
    beforeEach(() => {
        useSessionStore.setState({
            logs: {},
            day: undefined,
        });
        vi.clearAllMocks();
    });

    it('opens the history on the day being trained', () => {
        render(<TodayWorkout {...props} />);
        expect(screen.getByRole('link', { name: 'History' })).toHaveAttribute(
            'href',
            '/progress/r1?currentDay=1'
        );
    });

    // The card that says what today is doubles as the way to the plan it
    // trains: the routine here, the workout itself when it stands alone.
    it('opens the routine from the card', () => {
        render(<TodayWorkout {...props} />);
        expect(screen.getByRole('link', { name: /Push A/ })).toHaveAttribute(
            'href',
            '/routines/r1'
        );
    });

    // A routine with one day in it comes round again under the same workout
    // and exercise ids, so nothing in the tree changes identity when the day
    // does — and a row would sit there still holding what was typed into it
    // last time round.
    it('starts the next day with empty fields', async () => {
        const { rerender } = render(<TodayWorkout {...props} />);
        fireEvent.change(screen.getByLabelText('Weight set 1'), {
            target: { value: '80' },
        });
        fireEvent.change(screen.getByLabelText('Reps set 1'), {
            target: { value: '8' },
        });
        fireEvent.click(screen.getByLabelText('Save set 1'));
        fireEvent.click(screen.getByLabelText('Bank set 1'));
        await waitFor(() =>
            expect(screen.getByLabelText('Weight set 1')).toHaveValue('80')
        );

        rerender(
            <TodayWorkout
                {...props}
                week={3}
                logs={{}}
            />
        );
        await waitFor(() =>
            expect(screen.getByLabelText('Weight set 1')).toHaveValue('')
        );
        expect(screen.getByLabelText('Reps set 1')).toHaveValue('');
    });

    it('shows the routine, day and week', () => {
        render(<TodayWorkout {...props} />);
        expect(screen.getByText('Push A')).toBeInTheDocument();
        expect(screen.getByText('Week 2 of 8')).toBeInTheDocument();
    });

    // A routine's day is read before it is trained: the plan, no fields.
    // Starting it is the server's to record, and the day it sends back is the
    // one under way.
    it('shows the day as a preview until it is started', async () => {
        const { rerender } = render(
            <TodayWorkout
                {...props}
                started={false}
            />
        );
        expect(screen.getByText('Bench press')).toBeInTheDocument();
        expect(screen.queryByLabelText('Weight set 1')).not.toBeInTheDocument();
        expect(screen.queryByText('Skip to next day')).not.toBeInTheDocument();
        // No progress to show for a day not yet under way.
        expect(screen.queryByText('0/2 sets')).not.toBeInTheDocument();
        expect(screen.queryByRole('img', { name: '0/2 sets' })).toBeNull();

        fireEvent.click(screen.getByText('Start workout'));
        // With the client's time zone, for a day taken up again.
        await waitFor(() =>
            expect(startDay).toHaveBeenCalledWith('w1', 2, expect.any(String))
        );

        rerender(<TodayWorkout {...props} />);
        expect(screen.getByText('0/2 sets')).toBeInTheDocument();
        expect(screen.getByLabelText('Weight set 1')).toBeEnabled();
        expect(screen.getByLabelText('Weight set 2')).toBeDisabled();
        // Nothing logged yet: ending it now calls it off.
        expect(screen.getByText('Cancel workout')).toBeInTheDocument();
    });

    // From the first set on, ending it finishes it.
    it('says finish rather than cancel once a set is in', () => {
        render(
            <TodayWorkout
                {...props}
                logs={{ e1: { 0: { weight: 80, reps: 8 } } }}
            />
        );
        expect(screen.getByText('Finish workout')).toBeInTheDocument();
        expect(screen.queryByText('Cancel workout')).not.toBeInTheDocument();
    });

    // Taken up again, what it had before counts for nothing new.
    it('says cancel on a day taken up again until a new set is in', () => {
        const before = { e1: { 0: { weight: 80, reps: 8 } } };
        render(
            <TodayWorkout
                {...props}
                logs={before}
                locked={before}
            />
        );
        expect(screen.getByText('Cancel workout')).toBeInTheDocument();
    });

    // Coming back to a day with anything logged lands in it, not on its preview.
    it('opens the next set once the previous one is logged', () => {
        render(
            <TodayWorkout
                {...props}
                logs={{ e1: { 0: { weight: 80, reps: 8 } } }}
            />
        );
        expect(screen.queryByText('Start workout')).not.toBeInTheDocument();
        expect(screen.getByLabelText('Weight set 2')).toBeEnabled();
    });

    // Nothing logged, nothing to end: it goes back to being read, and the day
    // stays where it is.
    it('calls the day off with nothing logged, once confirmed', async () => {
        useToastStore.setState({ toasts: [] });
        render(withModals(<TodayWorkout {...props} />));
        fireEvent.click(screen.getByText('Cancel workout'));
        const dialog = await openConfirm();
        expect(dialog).toHaveTextContent(
            'You have not logged a single new set'
        );
        // The way out does not read as the action itself.
        expect(dialog).toHaveTextContent('Keep training');
        await acceptConfirm('Cancel workout');
        await waitFor(() => expect(cancelDay).toHaveBeenCalledWith('w1', 2));
        expect(skipDay).not.toHaveBeenCalled();
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Workout called off', kind: 'success' },
            ])
        );
    });

    // A set got in from another screen first: nothing was called off.
    it('says so when there was nothing to call off', async () => {
        vi.mocked(cancelDay).mockResolvedValueOnce({
            error: 'This workout already has sets logged',
        });
        useToastStore.setState({ toasts: [] });
        render(withModals(<TodayWorkout {...props} />));
        fireEvent.click(screen.getByText('Cancel workout'));
        await acceptConfirm('Cancel workout');
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                {
                    message: 'This workout already has sets logged',
                    kind: 'error',
                },
            ])
        );
    });

    it('confirms before finishing a day half done', async () => {
        render(
            withModals(
                <TodayWorkout
                    {...props}
                    logs={{ e1: { 0: { weight: 80, reps: 8 } } }}
                />
            )
        );
        fireEvent.click(screen.getByText('Finish workout'));
        expect(await openConfirm()).toHaveTextContent(
            'The sets you left blank stay blank'
        );
        expect(skipDay).not.toHaveBeenCalled();

        await declineConfirm();
        expect(confirmDialog()).not.toBeInTheDocument();
        expect(skipDay).not.toHaveBeenCalled();
    });

    it('moves on to the next day once the confirmation is accepted', async () => {
        useToastStore.setState({ toasts: [] });
        render(
            withModals(
                <TodayWorkout
                    {...props}
                    logs={{ e1: { 0: { weight: 80, reps: 8 } } }}
                />
            )
        );
        fireEvent.click(screen.getByText('Finish workout'));
        await acceptConfirm('Finish anyway');
        await waitFor(() => expect(skipDay).toHaveBeenCalledWith('r1'));
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Workout finished', kind: 'success' },
            ])
        );
    });

    it('raises an error toast when finishing fails', async () => {
        vi.mocked(skipDay).mockRejectedValueOnce(new Error('boom'));
        useToastStore.setState({ toasts: [] });
        render(
            withModals(
                <TodayWorkout
                    {...props}
                    logs={{ e1: { 0: { weight: 80, reps: 8 } } }}
                />
            )
        );
        fireEvent.click(screen.getByText('Finish workout'));
        await acceptConfirm('Finish anyway');
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Something went wrong', kind: 'error' },
            ])
        );
    });

    // The finished day is left behind by the next fetch: there is nothing to
    // finish, its sets stay open to a fix, and the day can be changed or the
    // week skipped again.
    it('shows a day done in full, with the controls of a day being read', () => {
        render(
            <TodayWorkout
                {...props}
                logs={full}
                days={[
                    { id: 'w1', name: 'Push A', index: 1, status: 'pending' },
                    { id: 'w2', name: 'Pull A', index: 2, status: 'pending' },
                ]}
            />
        );
        expect(screen.getByRole('status')).toHaveTextContent(
            'Workout complete'
        );
        expect(screen.getByRole('status')).toHaveClass('bg-done');
        expect(screen.getByLabelText('Weight set 1')).toBeEnabled();
        expect(screen.getByLabelText('Weight set 2')).toBeEnabled();
        expect(
            screen.queryByRole('button', { name: /Finish workout/ })
        ).not.toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Change day' })
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Skip week' })
        ).toBeInTheDocument();
    });

    // Skipping the last week of a routine with an end finishes it.
    it('finishes the routine instead of skipping its last week', async () => {
        useToastStore.setState({ toasts: [] });
        render(
            withModals(
                <TodayWorkout
                    {...props}
                    week={8}
                    started={false}
                />
            )
        );
        expect(
            screen.queryByRole('button', { name: 'Skip week' })
        ).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Finish routine' }));
        expect(await openConfirm()).toHaveTextContent('the routine ends');
        await acceptConfirm('Finish routine');
        await waitFor(() => expect(skipWeek).toHaveBeenCalledWith('r1'));
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Routine finished', kind: 'success' },
            ])
        );
    });

    // The last set in, the day stays on screen as done until the home screen
    // is read again: nothing moves on by itself, and its sets stay open.
    it.each([
        ['in the middle of the routine', 2],
        ['in its last week', 8],
    ])('stays on a day done in full %s', async (_, week) => {
        useToastStore.setState({ toasts: [] });
        render(
            <TodayWorkout
                {...props}
                week={week}
                logs={{ e1: { 0: full.e1[0] } }}
            />
        );
        fireEvent.change(screen.getByLabelText('Weight set 2'), {
            target: { value: '60' },
        });
        fireEvent.change(screen.getByLabelText('Reps set 2'), {
            target: { value: '10' },
        });
        fireEvent.click(screen.getByLabelText('Save set 2'));
        fireEvent.click(screen.getByLabelText('Bank set 2'));
        await waitFor(() =>
            expect(screen.getByRole('status')).toHaveTextContent(
                'Workout complete'
            )
        );
        // Open again once the save is through.
        await waitFor(() =>
            expect(screen.getByLabelText('Weight set 2')).toBeEnabled()
        );
        expect(useToastStore.getState().toasts).toEqual([]);
    });

    // The days left incomplete are counted on the button that reaches them.
    it('flags the days left incomplete on the button to change day', () => {
        render(
            <TodayWorkout
                {...props}
                started={false}
                days={[
                    { id: 'w0', name: 'Legs', index: 0, status: 'incomplete' },
                    { id: 'w1', name: 'Push A', index: 1, status: 'pending' },
                    { id: 'w2', name: 'Pull A', index: 2, status: 'pending' },
                ]}
            />
        );
        expect(
            screen.getByRole('button', { name: 'Change day (1 incomplete)' })
        ).toHaveTextContent('1');
    });

    // Every day of the week is listed: those done in full to be seen, not
    // picked.
    it('lists the days done in full as not to pick', async () => {
        render(
            withModals(
                <TodayWorkout
                    {...props}
                    started={false}
                    days={[
                        { id: 'w0', name: 'Legs', index: 0, status: 'done' },
                        {
                            id: 'w1',
                            name: 'Push A',
                            index: 1,
                            status: 'pending',
                        },
                        {
                            id: 'w2',
                            name: 'Pull A',
                            index: 2,
                            status: 'pending',
                        },
                    ]}
                />
            )
        );
        fireEvent.click(screen.getByRole('button', { name: 'Change day' }));
        expect(
            await screen.findByRole('button', { name: /Legs/ })
        ).toBeDisabled();
        expect(screen.getByRole('button', { name: /Legs/ })).toHaveTextContent(
            'Done'
        );
        expect(screen.getByRole('button', { name: /Pull A/ })).toBeEnabled();
    });

    // Only days done in full besides the one on screen: nothing to change to.
    it('offers no change of day when every other day is done', () => {
        render(
            <TodayWorkout
                {...props}
                started={false}
                days={[
                    { id: 'w0', name: 'Legs', index: 0, status: 'done' },
                    { id: 'w1', name: 'Push A', index: 1, status: 'pending' },
                ]}
            />
        );
        expect(
            screen.queryByRole('button', { name: /Change day/ })
        ).not.toBeInTheDocument();
    });

    // The day on screen is listed, but it is already the one shown.
    it('lists the day being read as not to pick', async () => {
        render(
            withModals(
                <TodayWorkout
                    {...props}
                    started={false}
                    days={[
                        {
                            id: 'w1',
                            name: 'Push A',
                            index: 1,
                            status: 'pending',
                        },
                        {
                            id: 'w2',
                            name: 'Pull A',
                            index: 2,
                            status: 'pending',
                        },
                    ]}
                />
            )
        );
        fireEvent.click(screen.getByRole('button', { name: 'Change day' }));
        expect(
            await screen.findByRole('button', { name: /Push A/ })
        ).toBeDisabled();
        expect(screen.getByText('Now')).toBeInTheDocument();
    });

    // Coming back from the history replays the payload this page was rendered
    // with, from before the set was logged. Hydrating from it again would empty
    // the field until the next reload.
    it('keeps what was logged when the same day comes back stale', () => {
        const { rerender } = render(<TodayWorkout {...props} />);
        useSessionStore.getState().save('e1', 0, { weight: 80, reps: 8 });
        rerender(
            <TodayWorkout
                {...props}
                logs={{}}
            />
        );
        expect(screen.getByLabelText('Weight set 1')).toHaveValue('80');
    });

    // The plan can change under an open screen, so a set is named by its slot
    // rather than its place: the server refuses one the plan no longer has.
    it('logs a set under its slot', async () => {
        render(<TodayWorkout {...props} />);
        fireEvent.change(screen.getByLabelText('Weight set 1'), {
            target: { value: '80' },
        });
        fireEvent.change(screen.getByLabelText('Reps set 1'), {
            target: { value: '5' },
        });
        fireEvent.click(screen.getByLabelText('Save set 1'));
        fireEvent.click(screen.getByLabelText('Bank set 1'));
        await waitFor(() =>
            expect(logSet).toHaveBeenCalledWith(
                'w1',
                2,
                'e1',
                '1',
                80,
                5,
                'normal'
            )
        );
    });

    // The store holds logs by place, and an edit moves sets about: a day
    // whose plan changed is loaded afresh rather than read in the old places.
    it('reloads the day when its plan has changed', () => {
        const { rerender } = render(
            <TodayWorkout
                {...props}
                logs={full}
            />
        );
        const [top, back] = props.workout.exercises[0].sets;
        rerender(
            <TodayWorkout
                {...props}
                workout={{
                    ...props.workout,
                    exercises: [
                        {
                            ...props.workout.exercises[0],
                            sets: [top, { ...top, kind: 'drop' }, back],
                        },
                    ],
                }}
                logs={{ e1: { 0: full.e1[0], 2: full.e1[1] } }}
            />
        );
        expect(screen.getByLabelText('Weight set DS1')).toHaveValue('');
        expect(screen.getByLabelText('Weight set 2')).toHaveValue('60');
    });

    // A one-day routine comes round again under the same workout id, and week 2
    // starts empty however week 1 ended.
    it('reloads the day when the week moves on', () => {
        const { rerender } = render(
            <TodayWorkout
                {...props}
                logs={full}
            />
        );
        rerender(
            <TodayWorkout
                {...props}
                week={3}
                logs={{}}
            />
        );
        expect(screen.getByLabelText('Weight set 1')).toHaveValue('');
    });

    it('says so when the day has no exercises', () => {
        render(
            <TodayWorkout
                {...props}
                workout={{ ...props.workout, exercises: [] }}
            />
        );
        expect(
            screen.getByText('This workout has no exercises yet.')
        ).toBeInTheDocument();
    });
});

describe('TodayWorkout, for a workout', () => {
    const workout = {
        ...props,
        routineName: 'Legs',
        week: 3,
        totalWeeks: null,
        kind: 'workout' as const,
    };

    beforeEach(() => {
        useSessionStore.setState({
            logs: {},
            day: undefined,
        });
        useToastStore.setState({ toasts: [] });
        vi.clearAllMocks();
    });

    it('opens the workout from the card', () => {
        render(<TodayWorkout {...workout} />);
        expect(screen.getByRole('link', { name: /Push A/ })).toHaveAttribute(
            'href',
            '/workouts/r1'
        );
    });

    // There are no weeks: the badge counts which time this is.
    it('says which time it is rather than which week', () => {
        render(<TodayWorkout {...workout} />);
        expect(screen.getByText('Session 3')).toBeInTheDocument();
        expect(screen.queryByText(/Week/)).not.toBeInTheDocument();
        expect(screen.getByText('Workout')).toBeInTheDocument();
    });

    it('is finished rather than skipped, once confirmed', async () => {
        render(
            withModals(
                <TodayWorkout
                    {...workout}
                    logs={{ e1: { 0: { weight: 80, reps: 8 } } }}
                />
            )
        );
        expect(screen.queryByText('Start workout')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Finish workout'));
        expect(await openConfirm()).toHaveTextContent(
            'The sets you left blank stay blank'
        );
        await acceptConfirm('Finish anyway');
        await waitFor(() => expect(skipDay).toHaveBeenCalledWith('r1'));
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Workout finished', kind: 'success' },
            ])
        );
    });

    // With nothing logged it is called off, not counted, and says so.
    it('is cancelled with nothing logged, and says so', async () => {
        render(withModals(<TodayWorkout {...workout} />));
        fireEvent.click(screen.getByText('Cancel workout'));
        expect(await openConfirm()).toHaveTextContent(
            'You have not logged a single new set'
        );
        await acceptConfirm('Cancel workout');
        await waitFor(() => expect(skipDay).toHaveBeenCalledWith('r1'));
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'Workout called off', kind: 'success' },
            ])
        );
    });

    // Done in full it is over: it says so, its sets stay open to a fix, and
    // it leaves the home screen when that is read again.
    it('shows a workout done in full as done, its sets still open', () => {
        render(
            <TodayWorkout
                {...workout}
                logs={full}
            />
        );
        expect(screen.getByRole('status')).toHaveTextContent(
            'Workout complete'
        );
        expect(screen.getByLabelText('Weight set 1')).toBeEnabled();
        expect(
            screen.queryByRole('button', { name: /Finish workout/ })
        ).not.toBeInTheDocument();
    });
});
