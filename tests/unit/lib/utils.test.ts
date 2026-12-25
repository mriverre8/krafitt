import { normalUsername } from '@/lib/utils';
import { describe, expect, it } from 'vitest';

describe('normalUsername', () => {
    // Looked up exactly: a capital, a stray space or the @ the app shows it
    // behind must not read as somebody else.
    it.each([
        ['  Ada_L ', 'ada_l'],
        ['@ada_l', 'ada_l'],
        [' @Ada.L', 'ada.l'],
        ['ada_l', 'ada_l'],
    ])('reads %s as %s', (typed, stored) => {
        expect(normalUsername(typed)).toBe(stored);
    });
});
