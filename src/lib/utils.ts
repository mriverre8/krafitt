/** An email as the searches compare it: case and stray spaces don't make it
    another address. */
export const normalEmail = (email: string) => email.trim().toLowerCase();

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
