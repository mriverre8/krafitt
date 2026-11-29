import {
    EditModeProvider,
    EditModeToggle,
    HiddenWhileEditing,
} from '@/components/routine/edit-mode';
import { RoutineOptions } from '@/components/routine/routine-options';
import type { FormAction } from '@/lib/forms';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useToastStore } from '@/store/toast';
import {
    acceptConfirm,
    declineConfirm,
    renderWithLocale,
    withModals,
} from '../../setup-helpers';

/** The header of the routine page, which is the only thing that renders the
    menu — and only out of edit mode, and only for the owner. */
function setup({
    rename = vi.fn<FormAction>(async () => ({ ok: true })),
    setDuration = vi.fn<FormAction>(async () => ({ ok: true })),
    onDelete = vi.fn(async () => {}),
    onDuplicate = vi.fn(async () => {}),
    onSave = vi.fn(async () => {}),
    setVisibility = vi.fn(async () => {}),
    /** As the page passes it: absent for an open-ended routine, or one over. */
    duration = { weeks: 8, min: 3 } as { weeks: number; min: number } | null,
    /** As the page passes them: no rename once finished, no edit once locked. */
    finished = false,
    editable = true,
    isPublic = false,
    /** As the page passes them: a member is handed the menu without the rows
        that belong to the owner alone, which is all of them but the way out. */
    people = { href: '/routines/r1/people', count: 3 } as
        { href: string; count: number } | undefined,
    onLeave = vi.fn(async () => {}),
    owner = true,
    /** As the page passes it: absent while the plan is incomplete. */
    exportHref = '/routines/r1/export' as string | null,
} = {}) {
    renderWithLocale(
        withModals(
            <EditModeProvider>
                <HiddenWhileEditing>
                    <RoutineOptions
                        name="Push Pull Legs"
                        rename={!owner || finished ? undefined : rename}
                        duration={
                            owner && duration
                                ? { ...duration, save: setDuration }
                                : undefined
                        }
                        people={owner ? people : undefined}
                        onLeave={owner ? undefined : onLeave}
                        onDelete={owner ? onDelete : undefined}
                        onDuplicate={owner ? onDuplicate : undefined}
                        onSave={owner ? undefined : onSave}
                        exportHref={exportHref ?? undefined}
                        isPublic={isPublic}
                        setVisibility={owner ? setVisibility : undefined}
                    />
                </HiddenWhileEditing>
                {/* As the pages stand it: one toggle beside the menu, which
                    is the Done once the edit is open. */}
                {owner && editable && <EditModeToggle />}
            </EditModeProvider>
        )
    );
    return {
        rename,
        setDuration,
        onDelete,
        onDuplicate,
        onSave,
        setVisibility,
    };
}

const options = () => screen.getByRole('button', { name: 'Options' });

describe('RoutineOptions', () => {
    it('holds every routine-level move behind one trigger', () => {
        setup();
        expect(screen.queryByText('Rename routine')).not.toBeInTheDocument();

        // Editing is not one of them any more: it has a button of its own
        // beside the menu, in reach without opening anything.
        expect(screen.getByText('Edit')).toBeInTheDocument();

        fireEvent.click(options());
        expect(screen.getByText('Rename routine')).toBeInTheDocument();
        expect(screen.getByText('Delete routine')).toBeInTheDocument();
    });

    it('still renames a routine that is locked but not finished', () => {
        setup({ editable: false });
        fireEvent.click(options());

        expect(screen.getByText('Rename routine')).toBeInTheDocument();
        expect(screen.queryByText('Edit')).not.toBeInTheDocument();
    });

    it('still offers to share a routine that is finished and locked', () => {
        setup({ finished: true, editable: false });
        fireEvent.click(options());

        // A finished block is the one most worth passing on, so sharing
        // outlives both renaming and editing.
        expect(screen.queryByText('Rename routine')).not.toBeInTheDocument();
        expect(screen.queryByText('Edit')).not.toBeInTheDocument();
        expect(screen.getByText('Make public')).toBeInTheDocument();
        expect(screen.getByText('Delete routine')).toBeInTheDocument();
    });

    it('shares a private routine from the menu', async () => {
        const { setVisibility } = setup();
        fireEvent.click(options());
        fireEvent.click(screen.getByText('Make public'));

        await waitFor(() => expect(setVisibility).toHaveBeenCalledWith(true));
    });

    it('offers the way back once it is public', async () => {
        const { setVisibility } = setup({ isPublic: true });
        fireEvent.click(options());
        expect(screen.queryByText('Make public')).not.toBeInTheDocument();
        fireEvent.click(screen.getByText('Make private'));

        await waitFor(() => expect(setVisibility).toHaveBeenCalledWith(false));
    });

    // The menu keeps the room it takes in the row — dropping it would move
    // the page under the press that opened the edit — and gives up everything
    // else: it is out of the accessibility tree and out of reach.
    it('gives way to a bare Done once editing', () => {
        setup();
        fireEvent.click(options());
        fireEvent.click(screen.getByText('Edit'));

        expect(screen.queryByRole('button', { name: 'Options' })).toBeNull();
        expect(
            screen.queryByRole('button', { name: 'Delete routine' })
        ).toBeNull();
        expect(screen.getByText('Done')).toBeInTheDocument();
    });

    it('deletes from the menu, once confirmed', async () => {
        const { onDelete } = setup();
        fireEvent.click(options());
        fireEvent.click(screen.getByText('Delete routine'));

        const dialog = await screen.findByRole('dialog');
        fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
        await waitFor(() => expect(onDelete).toHaveBeenCalled());
    });

    it('duplicates from the menu, once confirmed, and only for the owner', async () => {
        const { onDuplicate } = setup();
        fireEvent.click(options());
        fireEvent.click(screen.getByText('Duplicate routine'));

        await acceptConfirm('Duplicate routine');
        await waitFor(() => expect(onDuplicate).toHaveBeenCalled());
    });

    it('offers no duplicate to anyone but the owner', () => {
        setup({ owner: false });
        fireEvent.click(options());
        expect(screen.queryByText('Duplicate routine')).not.toBeInTheDocument();
    });

    it("saves someone else's routine from the menu, once confirmed", async () => {
        const { onSave } = setup({ owner: false });
        fireEvent.click(options());
        fireEvent.click(screen.getByText('Save routine'));

        await acceptConfirm('Save routine');
        await waitFor(() => expect(onSave).toHaveBeenCalled());
    });

    it('offers the owner no save of their own routine', () => {
        setup();
        fireEvent.click(options());
        expect(screen.queryByText('Save routine')).not.toBeInTheDocument();
    });

    it('downloads the routine as a spreadsheet, once confirmed', async () => {
        const click = vi
            .spyOn(HTMLAnchorElement.prototype, 'click')
            .mockImplementation(() => {});
        setup({ owner: false });
        fireEvent.click(options());
        const link = screen.getByRole('link', { name: 'Export to Excel' });
        expect(link).toHaveAttribute('href', '/routines/r1/export');
        expect(link).toHaveAttribute('download');

        // Nothing downloads on the way out: the question comes first.
        fireEvent.click(link);
        expect(click).not.toHaveBeenCalled();
        await acceptConfirm('Export to Excel');
        expect(click).toHaveBeenCalledOnce();
        expect(click.mock.contexts[0]).toHaveAttribute(
            'href',
            '/routines/r1/export'
        );
        click.mockRestore();
    });

    it('does not export a routine when the question is declined', async () => {
        const click = vi
            .spyOn(HTMLAnchorElement.prototype, 'click')
            .mockImplementation(() => {});
        setup({ owner: false });
        fireEvent.click(options());
        fireEvent.click(screen.getByRole('link', { name: 'Export to Excel' }));
        await declineConfirm();
        expect(click).not.toHaveBeenCalled();
        click.mockRestore();
    });

    it('offers no export of an incomplete routine', () => {
        setup({ exportHref: null });
        fireEvent.click(options());
        expect(screen.queryByText('Export to Excel')).not.toBeInTheDocument();
    });

    it('leaves the duration out when there is none to move', () => {
        setup({ duration: null });
        fireEvent.click(options());
        expect(screen.queryByText('Change duration')).not.toBeInTheDocument();
    });

    // Cutting a block short or running it on is the one edit a locked routine
    // still takes, so it holds the floor the page worked out.
    it('changes the duration through the dialog, no lower than its floor', async () => {
        const { setDuration } = setup({ editable: false });
        fireEvent.click(options());
        fireEvent.click(screen.getByText('Change duration'));

        const dialog = await screen.findByRole('dialog');
        const field = within(dialog).getByRole('spinbutton');
        const save = within(dialog).getByRole('button', { name: 'Save' });
        expect(field).toHaveValue(8);
        expect(field).toHaveAttribute('min', '3');
        expect(field).toHaveAttribute('max', '52');
        expect(save).toBeDisabled();

        fireEvent.change(field, { target: { value: '2' } });
        expect(save).toBeDisabled();

        fireEvent.change(field, { target: { value: '12' } });
        expect(save).toBeEnabled();
        fireEvent.click(save);

        await waitFor(() => expect(setDuration).toHaveBeenCalled());
        expect(setDuration.mock.calls[0][1].get('durationWeeks')).toBe('12');
        await waitFor(() =>
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        );
    });

    it('renames through the dialog, opening on the current name', async () => {
        const { rename } = setup();
        fireEvent.click(options());
        fireEvent.click(screen.getByText('Rename routine'));

        const dialog = await screen.findByRole('dialog');
        const field = within(dialog).getByRole('textbox');
        const save = within(dialog).getByRole('button', { name: 'Save' });
        expect(field).toHaveValue('Push Pull Legs');
        // Nothing to save until the name actually changes.
        expect(save).toBeDisabled();

        fireEvent.change(field, { target: { value: 'Upper Lower' } });
        expect(save).toBeEnabled();
        fireEvent.click(save);

        await waitFor(() => expect(rename).toHaveBeenCalled());
        expect(rename.mock.calls[0][1].get('name')).toBe('Upper Lower');

        // Saved is the one way out of the dialog that is not a cancel.
        await waitFor(() =>
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        );
    });
});

describe('RoutineOptions for someone who was let in', () => {
    // Who else is watching a person's numbers is theirs to know: the list is
    // the owner's page, and nobody else is even told it is there.
    it('never points anyone but the owner at the people of the routine', async () => {
        setup({ owner: false });

        fireEvent.click(screen.getByRole('button', { name: 'Options' }));
        await screen.findByRole('button', { name: /Leave routine/ });
        expect(
            screen.queryByRole('link', { name: /People/ })
        ).not.toBeInTheDocument();
    });

    it('points the owner at them, and offers them no way out', async () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: 'Options' }));
        expect(
            await screen.findByRole('link', { name: 'People (3)' })
        ).toHaveAttribute('href', '/routines/r1/people');
        expect(
            screen.queryByRole('button', { name: /Leave routine/ })
        ).not.toBeInTheDocument();
    });

    // Nobody is put on a routine with their say-so, so walking out is what
    // makes that acceptable. It names the routine before it happens.
    it('asks, naming the routine, before letting somebody walk out', async () => {
        const onLeave = vi.fn(async () => {});
        setup({ owner: false, onLeave });

        fireEvent.click(screen.getByRole('button', { name: 'Options' }));
        fireEvent.click(
            await screen.findByRole('button', { name: /Leave routine/ })
        );
        expect(onLeave).not.toHaveBeenCalled();

        const dialog = await screen.findByRole('dialog');
        expect(dialog).toHaveTextContent('Leave Push Pull Legs?');
        await acceptConfirm('Leave routine');

        await waitFor(() => expect(onLeave).toHaveBeenCalled());
    });
});

describe('RoutineOptions for a member', () => {
    const member = { owner: false };

    // Everything that would change the routine is gone; the way out is not.
    it('offers a way out and nothing else', async () => {
        setup(member);

        fireEvent.click(screen.getByRole('button', { name: 'Options' }));
        expect(
            await screen.findByRole('button', { name: /Leave routine/ })
        ).toBeInTheDocument();

        for (const name of [
            'Rename routine',
            'Change duration',
            'Edit',
            'Make public',
            'Delete routine',
        ]) {
            expect(
                screen.queryByRole('button', { name })
            ).not.toBeInTheDocument();
        }
        expect(
            screen.queryByRole('link', { name: /People/ })
        ).not.toBeInTheDocument();
    });
});

describe('the people row of RoutineOptions', () => {
    it('counts the people who are in', async () => {
        setup();

        fireEvent.click(screen.getByRole('button', { name: 'Options' }));
        expect(
            await screen.findByRole('link', { name: 'People (3)' })
        ).toHaveAttribute('href', '/routines/r1/people');
    });

    // A count is there to say how many. None is what the page says itself the
    // moment it opens, so "(0)" would be a number nobody needed.
    it('says no number when nobody is in', async () => {
        setup({ people: { href: '/routines/r1/people', count: 0 } });

        fireEvent.click(screen.getByRole('button', { name: 'Options' }));
        expect(
            await screen.findByRole('link', { name: 'People' })
        ).toBeInTheDocument();
    });
});

describe('RoutineOptions, for a workout', () => {
    const open = () =>
        fireEvent.click(screen.getByRole('button', { name: 'Options' }));

    it('makes a workout public in a workout’s own words', async () => {
        useToastStore.setState({ toasts: [] });
        const setVisibility = vi.fn(async () => {});
        renderWithLocale(
            withModals(
                <RoutineOptions
                    kind="workout"
                    name="Legs"
                    isPublic={false}
                    setVisibility={setVisibility}
                />
            )
        );
        open();
        fireEvent.click(screen.getByText('Make public'));
        await waitFor(() => expect(setVisibility).toHaveBeenCalledWith(true));
        await waitFor(() =>
            expect(useToastStore.getState().toasts).toMatchObject([
                { message: 'The workout is now public' },
            ])
        );
    });

    // Someone else's public workout: a copy among one's own workouts.
    it('saves someone else’s workout as a workout', async () => {
        const onSave = vi.fn(async () => {});
        renderWithLocale(
            withModals(
                <RoutineOptions
                    kind="workout"
                    name="Legs"
                    onSave={onSave}
                />
            )
        );
        open();
        fireEvent.click(screen.getByText('Save workout'));
        expect(await screen.findByRole('dialog')).toHaveTextContent(
            'Save the workout Legs to your workouts?'
        );
        await acceptConfirm('Save workout');
        await waitFor(() => expect(onSave).toHaveBeenCalledOnce());
    });
});
