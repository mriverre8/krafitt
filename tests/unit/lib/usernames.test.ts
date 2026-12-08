import { usernameCandidate, usernameFromEmail } from '@/lib/usernames';
import { describe, expect, it } from 'vitest';

describe('usernameFromEmail', () => {
    it('uses the normalized local part when it already meets Better Auth rules', () => {
        expect(usernameFromEmail('Ada.Lovelace@example.com')).toBe(
            'ada.lovelace'
        );
    });

    it('makes generated usernames compatible with Better Auth defaults', () => {
        expect(usernameFromEmail('ana+gym@example.com')).toBe('ana_gym');
        expect(usernameFromEmail('a@example.com')).toBe('user_a');
    });

    it('caps generated usernames at Better Auth maximum length', () => {
        expect(usernameFromEmail(`${'a'.repeat(31)}@example.com`)).toHaveLength(
            30
        );
    });
});

describe('usernameCandidate', () => {
    it('keeps the first candidate and suffixes later collisions within the cap', () => {
        expect(usernameCandidate('ana', 1)).toBe('ana');
        expect(usernameCandidate('ana', 2)).toBe('ana_2');
        expect(usernameCandidate('a'.repeat(30), 123)).toBe(
            `${'a'.repeat(26)}_123`
        );
    });
});
