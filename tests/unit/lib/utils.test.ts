import { emailIs, normalEmail } from '@/lib/utils';
import { describe, expect, it } from 'vitest';

describe('normalEmail', () => {
    // The searches compare what is typed against what was last asked: a
    // capital or a stray space must not read as a different address.
    it('drops case and the spaces around the address', () => {
        expect(normalEmail('  Ada@Example.COM ')).toBe('ada@example.com');
    });

    it('leaves an address that is already plain as it is', () => {
        expect(normalEmail('ada@example.com')).toBe('ada@example.com');
    });
});

// An ILIKE underneath: a wildcard let through would match a piece of an
// address, and spell it out letter by letter.
describe('emailIs', () => {
    it.each([
        ['a%', String.raw`a\%`],
        ['a_b@example.com', String.raw`a\_b@example.com`],
        [String.raw`a\%`, String.raw`a\\\%`],
        [' Ada@Example.com ', 'Ada@Example.com'],
    ])('takes %s literally', (typed, equals) => {
        expect(emailIs(typed)).toEqual({ equals, mode: 'insensitive' });
    });
});
