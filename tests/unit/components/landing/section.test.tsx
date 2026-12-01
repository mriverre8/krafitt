import { Section } from '@/components/landing/section';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithLocale } from '../../setup-helpers';

describe('Section', () => {
    it('renders the title, lead and children', () => {
        render(
            <Section
                id="editor"
                title="landing.editorTitle"
                lead="landing.feature1"
            >
                <p>Child content</p>
            </Section>
        );

        expect(
            screen.getByRole('heading', { name: 'Write the plan' })
        ).toHaveAttribute('id', 'editor-title');
        expect(
            screen.getByRole('region', { name: 'Write the plan' })
        ).toHaveAttribute('id', 'editor');
        expect(screen.getByText('Child content')).toBeInTheDocument();
    });

    it('translates its text', () => {
        renderWithLocale(
            <Section
                id="editor"
                title="landing.editorTitle"
                lead="landing.feature1"
            >
                <p>Child</p>
            </Section>,
            'es'
        );
        expect(
            screen.getByRole('heading', { name: 'Escribe el plan' })
        ).toBeInTheDocument();
    });
});
