import {
    EditModeProvider,
    EditModeToggle,
} from '@/components/routine/edit-mode';
import {
    RoutineDays,
    type RoutineDay,
} from '@/components/routine/routine-days';
import { ModalHost } from '@/components/modal/modal-host';
import { closeModal } from '@/store/modal';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { noopAction } from '../../setup-helpers';
import type { Problem } from '@/lib/validate';

const sets = [{ repMode: 'range', repMin: 4, repMax: 6, technique: 'Top set' }];

const day = (
    id: string,
    name: string,
    problems: Problem[] = []
): RoutineDay => ({
    id,
    name,
    exercises: [{ id: `${id}-e1`, name: `${name} press`, sets }],
    problems,
    faults: {},
    retired: [],
});

const days = [
    day('w1', 'Push A'),
    day('w2', 'Pull A', [{ where: 'Exercise 1', what: 'give it a name' }]),
    day('w3', 'Legs'),
];

const base = {
    days,
    saveExercises: noopAction,
    renameWorkout: noopAction,
    onDeleteWorkout: async () => {},
};

// `hidden: true` so the days that are off screen can be found at all — that
// they are hidden is the thing being asserted.
const panelOf = (name: string) =>
    screen
        .getByRole('heading', { name, hidden: true })
        .closest('[role="tabpanel"]');

const tab = (n: number) =>
    screen.getByRole('tab', { name: new RegExp(`^Day ${n},`) });

/** The rack with the real toggle above it: everything it says about a day is
    said while editing only. */
const renderEditing = (
    props: Partial<Parameters<typeof RoutineDays>[0]> = {}
) =>
    render(
        <EditModeProvider>
            <EditModeToggle />
            <RoutineDays
                {...base}
                {...props}
            />
            <ModalHost />
        </EditModeProvider>
    );

// The store outlives a render, so a dialog left open would greet the next test.
afterEach(() => closeModal());

describe('RoutineDays', () => {
    it('shows the first day and hides the rest', () => {
        render(<RoutineDays {...base} />);
        expect(panelOf('Push A')).toBeVisible();
        expect(panelOf('Pull A')).not.toBeVisible();
        expect(panelOf('Legs')).not.toBeVisible();
    });

    it('swaps which day is on screen', () => {
        render(<RoutineDays {...base} />);
        fireEvent.click(tab(3));
        expect(panelOf('Legs')).toBeVisible();
        expect(panelOf('Push A')).not.toBeVisible();
        expect(tab(3)).toHaveAttribute('aria-selected', 'true');
        expect(tab(1)).toHaveAttribute('aria-selected', 'false');
    });

    it('offers the days label and chevrons to move between days', () => {
        render(<RoutineDays {...base} />);
        expect(
            screen.getByRole('tablist', { name: 'Days' })
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Previous day' })
        ).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Next day' })).toBeEnabled();

        fireEvent.click(screen.getByRole('button', { name: 'Next day' }));
        expect(panelOf('Pull A')).toBeVisible();
        expect(
            screen.getByRole('button', { name: 'Previous day' })
        ).toBeEnabled();
    });

    // A new day belongs at the end of the rack it will appear in, and only
    // while the routine is open for editing.
    it('offers the new day from the end of the rack, in edit mode only', async () => {
        renderEditing({
            addDay: noopAction,
            hidesIncomplete: true,
        });
        expect(
            screen.queryByRole('button', { name: 'Add day' })
        ).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        fireEvent.click(screen.getByRole('button', { name: 'Add day' }));

        // The same dialog the renames use, asking the same question — but with
        // nothing to open on, so it suggests instead, and its button says which
        // of the two things it is about to do.
        const field = await screen.findByRole('textbox', { name: 'Day name' });
        expect(field).toHaveValue('');
        expect(field).toHaveAttribute(
            'placeholder',
            'e.g. Push, Legs, Upper A'
        );
        expect(field).toHaveAccessibleDescription(
            /the routine will go private/
        );
        expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Save' })
        ).not.toBeInTheDocument();
    });

    // Beside the chevrons, while editing a routine whose days can still move.
    it('offers to reorder the days in edit mode, keeping the day on screen', async () => {
        const reorderDays = vi.fn().mockResolvedValue(undefined);
        const { rerender } = renderEditing({ reorderDays });
        const reorder = () =>
            screen.queryByRole('button', { name: 'Reorder days' });
        expect(reorder()).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        fireEvent.click(reorder()!);
        fireEvent.click(
            await screen.findByRole('button', { name: 'Move Push A down' })
        );
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() =>
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        );
        expect(reorderDays).toHaveBeenCalledWith(['w2', 'w1', 'w3']);

        // The page comes back with the days in their new order, and Push A —
        // the day that was on screen — is still the one shown, now second.
        rerender(
            <EditModeProvider>
                <EditModeToggle />
                <RoutineDays
                    {...base}
                    days={[days[1], days[0], days[2]]}
                    reorderDays={reorderDays}
                />
                <ModalHost />
            </EditModeProvider>
        );
        expect(panelOf('Push A')).toBeVisible();
        expect(tab(2)).toHaveAttribute('aria-selected', 'true');
    });

    it('has nothing to reorder once the days are fixed, or with one day', () => {
        const { unmount } = renderEditing();
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        expect(
            screen.queryByRole('button', { name: 'Reorder days' })
        ).not.toBeInTheDocument();
        unmount();

        renderEditing({ days: [days[0]], reorderDays: async () => {} });
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        expect(
            screen.queryByRole('button', { name: 'Reorder days' })
        ).not.toBeInTheDocument();
    });

    // The page comes back with the new day at the end of the rack, and it is
    // the one to fill in — but only a day that was not there before counts.
    it('puts a day just added on screen', () => {
        const { rerender } = render(<RoutineDays {...base} />);
        expect(panelOf('Push A')).toBeVisible();

        rerender(
            <RoutineDays
                {...base}
                days={[...days, day('w4', 'Arms')]}
            />
        );
        expect(panelOf('Arms')).toBeVisible();
        expect(tab(4)).toHaveAttribute('aria-selected', 'true');

        // Moving or deleting days adds none: the day on screen stays put.
        fireEvent.click(tab(2));
        rerender(
            <RoutineDays
                {...base}
                days={[days[1], days[0], days[2]]}
            />
        );
        expect(tab(2)).toHaveAttribute('aria-selected', 'true');
    });

    it('moves with the arrow keys too', () => {
        render(<RoutineDays {...base} />);
        fireEvent.keyDown(tab(1), { key: 'ArrowRight' });
        expect(panelOf('Pull A')).toBeVisible();
        fireEvent.keyDown(tab(2), { key: 'End' });
        expect(panelOf('Legs')).toBeVisible();
        fireEvent.keyDown(tab(3), { key: 'Home' });
        expect(panelOf('Push A')).toBeVisible();
    });

    // The whole reason every day stays mounted: each one holds a draft that no
    // save has taken yet, and stepping away must not throw it out.
    it('keeps an unsaved draft while you look at another day', () => {
        renderEditing();
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        fireEvent.change(screen.getAllByLabelText('Exercise 1 name')[0], {
            target: { value: 'Incline press' },
        });

        fireEvent.click(tab(2));
        fireEvent.click(tab(1));
        expect(screen.getAllByLabelText('Exercise 1 name')[0]).toHaveValue(
            'Incline press'
        );
    });

    // The rack is a status board, and the colour on it is never the only teller.
    it('names the days that are not trainable yet', () => {
        renderEditing();
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        expect(tab(2)).toHaveAccessibleName('Day 2, Pull A, Incomplete');
        expect(tab(1)).toHaveAccessibleName('Day 1, Push A');
    });

    // Reading a routine, the rack is only a way to walk between the days: no
    // rule under the plates and no verdict in their names.
    it('keeps the verdicts out of read mode', () => {
        render(<RoutineDays {...base} />);
        expect(tab(2)).toHaveAccessibleName('Day 2, Pull A');
        expect(tab(2).lastElementChild).toHaveTextContent('2');
    });

    // Trainable-or-not is a verdict on what was saved, so an edited day drops
    // both colours until it is saved again.
    it('marks a day yellow while its draft is unsaved', () => {
        renderEditing();
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

        const rule = (n: number) => tab(n).lastElementChild;
        expect(rule(1)).toHaveClass('bg-done');
        expect(rule(2)).toHaveClass('bg-danger');

        fireEvent.change(screen.getAllByLabelText('Exercise 1 name')[0], {
            target: { value: 'Incline press' },
        });
        expect(rule(1)).toHaveClass('bg-draft');
        expect(tab(1)).toHaveAccessibleName('Day 1, Push A, unsaved changes');
        // Only the day that was touched.
        expect(rule(2)).toHaveClass('bg-danger');
    });

    it('has nothing to show for a routine with no days', () => {
        const { container } = render(
            <RoutineDays
                {...base}
                days={[]}
            />
        );
        expect(container).toBeEmptyDOMElement();
    });
});

describe('deleting a day of a public routine', () => {
    const whole = [day('w1', 'Push A'), day('w3', 'Legs')];

    async function askToDelete(
        props: Partial<Parameters<typeof RoutineDays>[0]>
    ) {
        renderEditing(props);
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        fireEvent.click(
            screen.getAllByRole('button', { name: 'Day options' })[0]
        );
        fireEvent.click(screen.getByRole('button', { name: 'Delete day' }));
        return screen.findByRole('dialog');
    }

    it('says so when it is the only one', async () => {
        expect(
            await askToDelete({ days: [whole[0]], hidesIncomplete: true })
        ).toHaveTextContent('go private');
    });

    it('has nothing to add while what is left is complete', async () => {
        const dialog = await askToDelete({
            days: whole,
            hidesIncomplete: true,
        });
        expect(dialog).toHaveTextContent('Delete Push A and its exercises?');
        expect(dialog).not.toHaveTextContent('go private');
    });

    it('has nothing to add on a private routine', async () => {
        expect(await askToDelete({ days: [whole[0]] })).not.toHaveTextContent(
            'go private'
        );
    });
});
