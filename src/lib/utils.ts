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

/** An email as the searches compare it: case and stray spaces don't make it
    another address. */
export const normalEmail = (email: string) => email.trim().toLowerCase();

/** The Prisma filter for exactly this email, whatever its case. Prisma turns a
    case-blind `equals` into an ILIKE and leaves its wildcards alone, so `a%`
    would find whoever's starts with an a: they are escaped here. */
export const emailIs = (email: string) => ({
    equals: email.trim().replace(/[\\%_]/g, '\\$&'),
    mode: 'insensitive' as const,
});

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
