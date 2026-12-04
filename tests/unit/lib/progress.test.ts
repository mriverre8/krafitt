import {
    HISTORY_WINDOW,
    historyWeeks,
    isRoutineFinished,
    isDayFixable,
    isWeekClosed,
    isRoutineLocked,
    isSessionComplete,
    isSetEnabled,
    dayStatuses,
    positionFromCursor,
    profileRoutines,
    routineStatus,
    setMove,
    sectionOf,
    toKind,
    weekState,
    workoutRuns,
    type Logs,
} from '@/lib/progress';
import { describe, expect, it } from 'vitest';

/** Only the number of sets matters here, so the rows can be empty objects. */
const plan = (id: string, count: number) => ({
    id,
    sets: Array.from({ length: count }, () => ({})),
});

const exercises = [plan('a', 2), plan('b', 1)];

describe('setMove', () => {
    const before = { weight: 80, reps: 8 };

    // The usual shape of a working set moving forward: more bar, fewer reps.
    it('answers on the weight whatever the reps did', () => {
        expect(setMove({ weight: 82.5, reps: 8 }, before)).toEqual({
            dir: 'up',
            part: 'weight',
        });
        expect(setMove({ weight: 85, reps: 6 }, before)).toEqual({
            dir: 'up',
            part: 'weight',
        });
    });

    // The bar leads absolutely: extra reps do not buy back a lighter bar.
    it('calls a lighter bar a drop however many reps came with it', () => {
        expect(setMove({ weight: 75, reps: 12 }, before)).toEqual({
            dir: 'down',
            part: 'weight',
        });
    });

    it('lets the reps answer once the bar has not moved', () => {
        expect(setMove({ weight: 80, reps: 9 }, before)).toEqual({
            dir: 'up',
            part: 'reps',
        });
        expect(setMove({ weight: 80, reps: 6 }, before)).toEqual({
            dir: 'down',
            part: 'reps',
        });
    });

    // Same bar, same reps, one notch easier: the only progress there was.
    it('falls through to how it felt when both numbers repeated', () => {
        expect(
            setMove({ weight: 80, reps: 8, effort: 'easy' }, before)
        ).toEqual({ dir: 'up', part: 'effort' });
        expect(
            setMove({ weight: 80, reps: 8, effort: 'fail' }, before)
        ).toEqual({ dir: 'down', part: 'effort' });
        expect(
            setMove(
                { weight: 80, reps: 8, effort: 'normal' },
                { ...before, effort: 'hard' }
            )
        ).toEqual({ dir: 'up', part: 'effort' });
    });

    // An unmarked set is a normal one, so it neither gains nor loses against
    // another unmarked set.
    it('says nothing about a set that repeated itself down to the feel', () => {
        expect(setMove({ weight: 80, reps: 8 }, before)).toBeNull();
        expect(
            setMove(
                { weight: 80, reps: 8, effort: 'normal' },
                { ...before, effort: 'normal' }
            )
        ).toBeNull();
        expect(
            setMove({ weight: 80, reps: 8, effort: 'normal' }, before)
        ).toBeNull();
    });
});

describe('weekState', () => {
    // Two days a week, so the cursor walks 0=W1D1, 1=W1D2, 2=W2D1, 3=W2D2...
    it('splits the weeks around the cursor, day by day', () => {
        expect(weekState(3, 1, 0, 2)).toBe('past');
        expect(weekState(3, 2, 0, 2)).toBe('past');
        expect(weekState(3, 2, 1, 2)).toBe('current');
        expect(weekState(3, 3, 0, 2)).toBe('upcoming');
    });

    it('leaves every week ahead of a routine that has not started', () => {
        expect(weekState(0, 1, 0, 2)).toBe('current');
        expect(weekState(0, 1, 1, 2)).toBe('upcoming');
    });

    it('puts every week behind a routine that is over', () => {
        expect(weekState(6, 3, 1, 2)).toBe('past');
    });

    // Three days a week, the cursor on week 2's first and its third picked.
    it('makes the picked day the current one, the cursor day still to come', () => {
        expect(weekState(3, 2, 2, 3, 2)).toBe('current');
        expect(weekState(3, 2, 0, 3, 2)).toBe('upcoming');
        expect(weekState(3, 1, 2, 3, 2)).toBe('past');
    });

    // An incomplete day taken up again, the cursor on week 2's second.
    it('makes a day picked behind the cursor the current one', () => {
        expect(weekState(4, 2, 0, 3, 0)).toBe('current');
        expect(weekState(4, 2, 1, 3, 0)).toBe('upcoming');
    });
});

describe('positionFromCursor', () => {
    it('walks day by day and then week by week', () => {
        expect(positionFromCursor(0, 2, 3)).toEqual({
            week: 1,
            workoutIndex: 0,
        });
        expect(positionFromCursor(1, 2, 3)).toEqual({
            week: 1,
            workoutIndex: 1,
        });
        expect(positionFromCursor(2, 2, 3)).toEqual({
            week: 2,
            workoutIndex: 0,
        });
        expect(positionFromCursor(5, 2, 3)).toEqual({
            week: 3,
            workoutIndex: 1,
        });
    });

    it('returns null once the routine is over, or when it has no workouts', () => {
        expect(positionFromCursor(6, 2, 3)).toBeNull();
        expect(positionFromCursor(0, 0, 3)).toBeNull();
    });

    it('keeps walking an open-ended routine past any week', () => {
        expect(positionFromCursor(6, 2, null)).toEqual({
            week: 4,
            workoutIndex: 0,
        });
        expect(positionFromCursor(999, 2, null)).not.toBeNull();
        expect(positionFromCursor(0, 0, null)).toBeNull();
    });
});

describe('dayStatuses', () => {
    // Five days a week: cursor 7 is week 2, day 3.
    it('lists the whole week, the days behind the cursor incomplete', () => {
        expect(dayStatuses(7, 5, new Set(), new Set())).toEqual([
            { index: 0, status: 'incomplete' },
            { index: 1, status: 'incomplete' },
            { index: 2, status: 'pending' },
            { index: 3, status: 'pending' },
            { index: 4, status: 'pending' },
        ]);
    });

    // A day done in full is listed too, to be seen rather than picked.
    it('marks the days done in full, and those closed with blanks', () => {
        expect(dayStatuses(7, 5, new Set([0, 3]), new Set([4]))).toEqual([
            { index: 0, status: 'done' },
            { index: 1, status: 'incomplete' },
            { index: 2, status: 'pending' },
            { index: 3, status: 'done' },
            { index: 4, status: 'incomplete' },
        ]);
    });

    it('starts the week over at its first day', () => {
        expect(
            dayStatuses(5, 5, new Set(), new Set()).every(
                (d) => d.status === 'pending'
            )
        ).toBe(true);
    });

    it('lists nothing on a routine with no days', () => {
        expect(dayStatuses(0, 0, new Set(), new Set())).toEqual([]);
    });
});

describe('historyWeeks', () => {
    it('lays out every week of a routine that has an end', () => {
        expect(historyWeeks(3, 4, 2)).toEqual([1, 2, 3]);
    });

    // Ten rows, and the tenth week of one window is the first row of the next:
    // the week just finished stays on screen as the one to beat.
    it('holds an open-ended routine to a rolling ten weeks', () => {
        const window = (cursor: number) => historyWeeks(null, cursor, 2);
        const first = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

        expect(window(0)).toEqual(first);
        // Week 10, still being trained: the window it belongs to is intact.
        expect(window(18)).toEqual(first);
        // Week 11: the ten weeks start again on the week just finished.
        expect(window(20)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
        expect(window(36)).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18, 19]);
        expect(window(38)).toEqual([19, 20, 21, 22, 23, 24, 25, 26, 27, 28]);
    });

    it('always draws the same number of rows, days or no days', () => {
        expect(historyWeeks(null, 0, 0)).toHaveLength(HISTORY_WINDOW);
        expect(historyWeeks(null, 500, 3)).toHaveLength(HISTORY_WINDOW);
    });
});

describe('isRoutineFinished', () => {
    it('is done once the cursor has walked every week', () => {
        expect(isRoutineFinished(5, 2, 3)).toBe(false);
        expect(isRoutineFinished(6, 2, 3)).toBe(true);
        expect(isRoutineFinished(99, 2, 3)).toBe(true);
    });

    it('never calls an empty routine finished', () => {
        expect(isRoutineFinished(0, 0, 3)).toBe(false);
        expect(isRoutineFinished(10, 0, 3)).toBe(false);
    });

    it('never calls an open-ended routine finished', () => {
        expect(isRoutineFinished(999, 2, null)).toBe(false);
    });
});

describe('isRoutineLocked', () => {
    const shelved = { isActive: false, cursor: 0, sessionCount: 0 };

    it('leaves an untouched routine editable', () => {
        expect(isRoutineLocked(shelved)).toBe(false);
    });

    it('locks it as soon as it is being trained', () => {
        expect(isRoutineLocked({ ...shelved, isActive: true })).toBe(true);
        expect(isRoutineLocked({ ...shelved, cursor: 1 })).toBe(true);
    });

    // Activated, the first day half logged, then another routine took over:
    // the cursor never moved, but those sets point at these exercises.
    it('locks one that was left behind with sets logged against it', () => {
        expect(isRoutineLocked({ ...shelved, sessionCount: 1 })).toBe(true);
    });
});

describe('profileRoutines', () => {
    const routine = (id: string, extra: Record<string, boolean> = {}) => ({
        id,
        isActive: false,
        isPublic: false,
        finished: false,
        ...extra,
    });

    const active = routine('active', { isActive: true });
    const publicActive = routine('active', { isActive: true, isPublic: true });
    const done = routine('done', { isPublic: true, finished: true });
    const quiet = routine('quiet', { finished: true });
    const shared = routine('shared', { isPublic: true });

    it('shows me my own active routine even when it is private', () => {
        expect(profileRoutines([active, done], true).active).toBe(active);
    });

    it('hides a private active routine from a visitor', () => {
        expect(profileRoutines([active, done], false).active).toBeUndefined();
        expect(profileRoutines([publicActive], false).active).toBe(
            publicActive
        );
    });

    it('lists the finished routines that were shared, and nothing else', () => {
        const { published } = profileRoutines(
            [done, quiet, shared, publicActive],
            true
        );
        expect(published.map((r) => r.id)).toEqual(['done']);
    });
});

describe('isSetEnabled', () => {
    it('opens the first set of every exercise when nothing is logged', () => {
        const logs: Logs = {};
        expect(isSetEnabled(exercises, logs, 'a', 0)).toBe(true);
        expect(isSetEnabled(exercises, logs, 'a', 1)).toBe(false);
        expect(isSetEnabled(exercises, logs, 'b', 0)).toBe(true);
    });

    it('moves on to the next field once the previous one is filled', () => {
        const logs: Logs = { a: { 0: { weight: 60, reps: 8 } } };
        expect(isSetEnabled(exercises, logs, 'a', 1)).toBe(true);
    });

    it('keeps exercises independent', () => {
        const logs: Logs = { b: { 0: { weight: 20, reps: 12 } } };
        expect(isSetEnabled(exercises, logs, 'a', 1)).toBe(false);
        expect(isSetEnabled(exercises, logs, 'a', 0)).toBe(true);
    });

    it('rejects a set that does not exist', () => {
        expect(isSetEnabled(exercises, {}, 'a', 99)).toBe(false);
        expect(isSetEnabled(exercises, {}, 'nope', 0)).toBe(false);
    });

    it('accepts 0 kg (bodyweight) but not 0 reps', () => {
        expect(
            isSetEnabled(
                exercises,
                { a: { 0: { weight: 0, reps: 10 } } },
                'a',
                1
            )
        ).toBe(true);
        expect(
            isSetEnabled(
                exercises,
                { a: { 0: { weight: 60, reps: 0 } } },
                'a',
                1
            )
        ).toBe(false);
    });
});

describe('isSessionComplete', () => {
    it('is only complete once the very last set is logged', () => {
        const almost: Logs = {
            a: { 0: { weight: 60, reps: 8 }, 1: { weight: 60, reps: 7 } },
        };
        expect(isSessionComplete(exercises, almost)).toBe(false);
        expect(
            isSessionComplete(exercises, {
                ...almost,
                b: { 0: { weight: 30, reps: 12 } },
            })
        ).toBe(true);
    });

    it('never completes a workout that has no exercises', () => {
        expect(isSessionComplete([], {})).toBe(false);
    });

    // A preview exercise is shown but never logged: the day is done without it.
    it('leaves a preview exercise out of the sets to log', () => {
        const day = [plan('a', 1), { ...plan('b', 2), preview: true }];
        const logs: Logs = { a: { 0: { weight: 60, reps: 8 } } };
        expect(isSessionComplete(day, logs)).toBe(true);
        expect(isSetEnabled(day, {}, 'b', 0)).toBe(false);
    });
});

describe('routineStatus', () => {
    const shelf = { isActive: false, finished: false, canActivate: true };

    // The card's badge and the list's status filter both read this, so the
    // order is what keeps a filter from finding a card wearing another badge.
    it('ranks finished over active, and splits the shelf on completeness', () => {
        expect(
            routineStatus({ ...shelf, isActive: true, finished: true })
        ).toBe('finished');
        expect(routineStatus({ ...shelf, isActive: true })).toBe('active');
        expect(routineStatus(shelf)).toBe('pending');
        expect(routineStatus({ ...shelf, canActivate: false })).toBe(
            'incomplete'
        );
    });
});

describe('isWeekClosed', () => {
    it('closes the weeks before the cursor’s, never its own', () => {
        // Cursor 5 of 2 days a week: week 3, its first day behind.
        expect(isWeekClosed(5, 2, 2)).toBe(true);
        expect(isWeekClosed(5, 3, 2)).toBe(false);
        expect(isWeekClosed(5, 4, 2)).toBe(false);
        expect(isWeekClosed(5, 0, 2)).toBe(false);
    });

    it('closes every time of a workout already done', () => {
        expect(isWeekClosed(3, 3, 1)).toBe(true);
        expect(isWeekClosed(3, 4, 1)).toBe(false);
    });
});

describe('isDayFixable', () => {
    // Cursor 4 of 3 days a week: week 2, its second day (index 1) on screen.
    it('fixes any day of a week that is over', () => {
        expect(isDayFixable(4, 1, 1, 3, -1, false)).toBe(true);
    });

    it('fixes a day of this week done in full, off the home screen', () => {
        expect(isDayFixable(4, 2, 0, 3, -1, true)).toBe(true);
        expect(isDayFixable(4, 2, 2, 3, -1, true)).toBe(true);
        // Left with blanks: taken up again from the home screen.
        expect(isDayFixable(4, 2, 0, 3, -1, false)).toBe(false);
    });

    it('never the day on the home screen, picked or the cursor’s own', () => {
        expect(isDayFixable(4, 2, 1, 3, -1, true)).toBe(false);
        expect(isDayFixable(4, 2, 2, 3, 2, true)).toBe(false);
        // Another day picked: the cursor's own is off the screen.
        expect(isDayFixable(4, 2, 1, 3, 2, true)).toBe(true);
    });

    it('never a week still to come, nor a workout’s time under way', () => {
        expect(isDayFixable(4, 3, 0, 3, -1, true)).toBe(false);
        expect(isDayFixable(3, 4, 0, 1, -1, true)).toBe(false);
    });
});

describe('workoutRuns', () => {
    const range = (from: number, to: number) =>
        Array.from({ length: to - from + 1 }, (_, i) => from + i);

    it('fills ten columns, the ones not reached yet left to come', () => {
        expect(workoutRuns(0)).toEqual(range(1, 10));
        expect(workoutRuns(3)).toEqual(range(1, 10));
        // Nine done: the tenth is the next one, still in the first ten.
        expect(workoutRuns(9)).toEqual(range(1, 10));
    });

    it('rolls on by one, the next time always last', () => {
        expect(workoutRuns(10)).toEqual(range(2, 11));
        expect(workoutRuns(11)).toEqual(range(3, 12));
        expect(workoutRuns(50)).toEqual(range(42, 51));
    });
});

describe('routine kinds', () => {
    it('reads anything but a workout as a routine', () => {
        expect(toKind('workout')).toBe('workout');
        expect(toKind('routine')).toBe('routine');
        expect(toKind('')).toBe('routine');
    });

    it('sends each kind to its own section', () => {
        expect(sectionOf('workout')).toBe('/workouts');
        expect(sectionOf('routine')).toBe('/routines');
    });
});
