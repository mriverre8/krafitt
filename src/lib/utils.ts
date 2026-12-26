import { WEIGHT } from './constants';

/** Kilos as typed: digits and one decimal point, a comma read as the point —
    it is what a Spanish or Catalan decimal keypad offers — and no more digits
    either side of it than `WEIGHT` allows. Text boxes rather than number ones,
    as in the editor: a number box takes a minus sign. */
export function kilos(value: string) {
    const [whole, ...decimals] = value
        .replace(/,/g, '.')
        .replace(/[^\d.]/g, '')
        .split('.');
    const kept = whole.slice(0, WEIGHT.digits);
    return decimals.length
        ? `${kept}.${decimals.join('').slice(0, WEIGHT.decimals)}`
        : kept;
}

/** A username as it is stored, from one as it is typed: Better Auth keeps them
    in lower case, and the app shows them behind an @ that is not part of it. */
export const normalUsername = (username: string) =>
    username.trim().replace(/^@/, '').toLowerCase();

/** Text as a search compares it, without accents or capitals: "maria" is how
    María gets typed. Taken apart (NFD), an accent is a mark after its letter. */
export const plain = (text: string) =>
    text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

/** Whether `text` holds what was typed in a search. A bare accent is looked for
    as it is: nothing is left of it otherwise, and nothing is in every text. */
export const holds = (text: string, typed: string) =>
    plain(text).includes(plain(typed) || typed);

/** The calendar day `date` falls on in `timeZone`, as YYYY-MM-DD. The server
    knows no one's zone, so it is the client's to send: one missing or not a
    zone at all reads as UTC. */
export function calendarDay(date: Date, timeZone?: string): string {
    try {
        return date.toLocaleDateString('en-CA', {
            timeZone: timeZone || 'UTC',
        });
    } catch {
        return date.toLocaleDateString('en-CA', { timeZone: 'UTC' });
    }
}
