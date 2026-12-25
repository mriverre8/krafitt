import { Modal } from '@/components/modal/modal';
import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';

// jsdom focuses inside a closed dialog and a browser does not, so what is
// checked is the order: open first, and only then the field that asks for it.
it('is already open when what it holds is mounted', () => {
    let open: boolean | undefined;
    render(
        <Modal
            title="Add day"
            onClose={() => {}}
        >
            <input
                aria-label="Day name"
                autoFocus
                ref={(field) => {
                    if (field) open = field.closest('dialog')?.open;
                }}
            />
        </Modal>
    );

    expect(open).toBe(true);
    expect(screen.getByLabelText('Day name')).toHaveFocus();
});
