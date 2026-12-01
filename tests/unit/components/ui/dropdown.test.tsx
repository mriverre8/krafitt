import { Dropdown } from '@/components/ui/dropdown';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

function renderDropdown() {
    return render(
        <div>
            <span>outside</span>
            <Dropdown
                label="Menu"
                icon={<span>icon</span>}
            >
                {(close) => (
                    <button
                        type="button"
                        onClick={close}
                    >
                        item
                    </button>
                )}
            </Dropdown>
        </div>
    );
}

const trigger = () => screen.getByRole('button', { name: 'Menu' });

/** Closed at once for the trigger and out of reach, gone once its close has
    played. */
async function expectClosed() {
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'item' })).toBeNull();
    await waitFor(() =>
        expect(screen.queryByText('item')).not.toBeInTheDocument()
    );
}

describe('Dropdown', () => {
    it('stays closed until the trigger is clicked', () => {
        renderDropdown();
        expect(screen.queryByText('item')).not.toBeInTheDocument();
        expect(trigger()).toHaveAttribute('aria-expanded', 'false');

        fireEvent.click(trigger());
        expect(screen.getByText('item')).toBeInTheDocument();
        expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes on a second click of the trigger', async () => {
        renderDropdown();
        fireEvent.click(trigger());
        fireEvent.click(trigger());
        await expectClosed();
    });

    it('closes when clicking outside', async () => {
        renderDropdown();
        fireEvent.click(trigger());
        fireEvent.mouseDown(screen.getByText('outside'));
        await expectClosed();
    });

    it('closes on Escape', async () => {
        renderDropdown();
        fireEvent.click(trigger());
        fireEvent.keyDown(document, { key: 'Escape' });
        await expectClosed();
    });

    it('lets an item close the menu', async () => {
        renderDropdown();
        fireEvent.click(trigger());
        fireEvent.click(screen.getByText('item'));
        await expectClosed();
    });

    // It grows out of the trigger rather than blinking in, and leaves the
    // same way, faster: the classes .t-dropdown animates between.
    it('opens from rest and plays its close before it leaves', async () => {
        renderDropdown();
        fireEvent.click(trigger());
        const panel = screen.getByText('item').parentElement!;
        expect(panel).toHaveClass('t-dropdown');
        expect(panel).toHaveAttribute('data-origin', 'top-right');
        await waitFor(() => expect(panel).toHaveClass('is-open'));

        fireEvent.click(trigger());
        expect(panel).toHaveClass('is-closing');
        expect(panel).toHaveAttribute('inert');
        await waitFor(() => expect(panel).not.toBeInTheDocument());
    });
});
