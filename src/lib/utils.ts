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
