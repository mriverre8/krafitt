import {
    addWorkout,
    createWorkout,
    deleteWorkout,
    duplicateRoutine,
    cancelDay,
    logPastSet,
    logSet,
    pickDay,
    renameWorkout,
    reorderWorkouts,
    saveExercises,
    saveRoutine,
    sendRoutine,
    setActiveRoutine,
    setRoutineVisibility,
    skipDay,
    skipWeek,
    startDay,
} from '@/app/actions';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const findFirst = vi.fn();
const update = vi.fn();
const updateMany = vi.fn();
const create = vi.fn();
const transaction = vi.fn();
const countLogs = vi.fn();
const upsertLog = vi.fn();
const findLogs = vi.fn();
const findWorkout = vi.fn();
const upsertSession = vi.fn();
const updateSession = vi.fn();
const deleteSessions = vi.fn();
const findSessions = vi.fn();
const countSessions = vi.fn();
const updateSessions = vi.fn();
const findSession = vi.fn();
const findSessionBy = vi.fn();
const findWorkouts = vi.fn();
const updateWorkout = vi.fn();
const requireUnstarted = vi.fn();
const upsertRequest = vi.fn();
const findUsers = vi.fn();
const requireRoutine = vi.fn();
const routineDetail = vi.fn();
const isMember = vi.fn();
const redirect = vi.fn((to: string) => {
    throw new Error(`redirect ${to}`);
});

vi.mock('@/lib/auth', () => ({ requireUser: async () => ({ id: 'ada' }) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({
    redirect: (to: string) => redirect(to),
}));
vi.mock('@/lib/db', () => ({
    prisma: {
        user: { findMany: (...args: unknown[]) => findUsers(...args) },
        routine: {
            findFirst: (...args: unknown[]) => findFirst(...args),
            update: (...args: unknown[]) => update(...args),
            updateMany: (...args: unknown[]) => updateMany(...args),
            create: (...args: unknown[]) => create(...args),
        },
        setLog: {
            count: (...args: unknown[]) => countLogs(...args),
            upsert: (...args: unknown[]) => upsertLog(...args),
            findMany: (...args: unknown[]) => findLogs(...args),
        },
        workout: {
            findMany: (...args: unknown[]) => findWorkouts(...args),
            findUnique: (...args: unknown[]) => findWorkout(...args),
            update: (...args: unknown[]) => updateWorkout(...args),
            count: async () => 1,
            create: async () => ({}),
            delete: async () => ({}),
        },
        exercise: {
            findMany: async () => [],
            deleteMany: () => {},
            updateMany: () => {},
            create: () => {},
        },
        workoutSession: {
            upsert: (...args: unknown[]) => upsertSession(...args),
            update: (...args: unknown[]) => updateSession(...args),
            deleteMany: (...args: unknown[]) => deleteSessions(...args),
            findMany: (...args: unknown[]) => findSessions(...args),
            count: (...args: unknown[]) => countSessions(...args),
            updateMany: (...args: unknown[]) => updateSessions(...args),
            findFirst: (...args: unknown[]) => findSession(...args),
            findUnique: (...args: unknown[]) => findSessionBy(...args),
        },
        routineRequest: {
            upsert: (...args: unknown[]) => upsertRequest(...args),
        },
        $transaction: (...args: unknown[]) => transaction(...args),
    },
}));
vi.mock('@/lib/access', async (importOriginal) => ({
    // The real check on a routine already read: `logSet` goes through it.
    requireOwner: (await importOriginal<typeof import('@/lib/access')>())
        .requireOwner,
    requireRoutine: (...args: unknown[]) => requireRoutine(...args),
    requireEditableRoutine: (...args: unknown[]) => requireRoutine(...args),
    requireUnstartedRoutine: (...args: unknown[]) => requireUnstarted(...args),
    routineIdOfWorkout: async () => 'r2',
}));
// The real `weekChoices`: what can be picked is the rule under test.
vi.mock('@/lib/queries', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@/lib/queries')>()),
    routineDetail: (...args: unknown[]) => routineDetail(...args),
    isMember: (...args: unknown[]) => isMember(...args),
}));

// The real translator, so the messages under test are the shipped ones.
vi.mock('@/i18n/server', async () => {
    const { createT, dictionaries } = await import('@/i18n/config');
    return { getT: async () => createT(dictionaries.en) };
});

/** A plan with nothing missing: one exercise of one set of 8–10. */
const plan = (kind: string) => ({
    id: 'r2',
    kind,
    cursor: 0,
    durationWeeks: kind === 'workout' ? null : 4,
    workouts: [
        {
            exercises: [
                {
                    name: 'Squat',
                    sets: [
                        {
                            repMode: 'range',
                            repMin: 8,
                            repMax: 10,
                            kind: 'normal',
                            value: null,
                            technique: null,
                        },
                    ],
                },
            ],
        },
    ],
});

beforeEach(() => {
    for (const mock of [
        findFirst,
        update,
        updateMany,
        create,
        transaction,
        countLogs,
        upsertLog,
        findLogs,
        findWorkout,
        upsertSession,
        updateSession,
        deleteSessions,
        findSessions,
        countSessions,
        updateSessions,
        findSession,
        findSessionBy,
        findWorkouts,
        updateWorkout,
        requireUnstarted,
        upsertRequest,
        requireRoutine,
        routineDetail,
    ])
        mock.mockReset();
    redirect.mockClear();
    isMember.mockReset().mockResolvedValue(false);
    requireRoutine.mockResolvedValue({ id: 'r2', kind: 'routine' });
    findLogs.mockResolvedValue([]);
    updateMany.mockResolvedValue({ count: 1 });
    updateSessions.mockResolvedValue({ count: 1 });
    deleteSessions.mockResolvedValue({ count: 1 });
});

describe('setActiveRoutine', () => {
    // A workout under way is never pushed off the home screen: it is finished
    // or left, and the user is told which one is in the way.
    it('refuses while a workout is being done', async () => {
        routineDetail.mockResolvedValue(plan('routine'));
        findFirst.mockResolvedValue({ name: 'Legs' });

        await expect(setActiveRoutine('r2')).resolves.toEqual({
            error: 'Finish the workout Legs first',
        });
        expect(findFirst.mock.calls[0][0].where).toEqual({
            creatorId: 'ada',
            kind: 'workout',
            isActive: true,
            id: { not: 'r2' },
        });
        expect(transaction).not.toHaveBeenCalled();
    });

    // A routine there is only set aside: it keeps its progress.
    it('takes the place of whatever else is active', async () => {
        routineDetail.mockResolvedValue(plan('workout'));
        findFirst.mockResolvedValue(null);

        await expect(setActiveRoutine('r2')).resolves.toBeUndefined();
        expect(updateMany).toHaveBeenCalledWith({
            where: { creatorId: 'ada' },
            data: { isActive: false },
        });
        expect(update).toHaveBeenCalledWith({
            where: { id: 'r2' },
            data: { isActive: true },
        });
    });
});

describe('skipDay', () => {
    it('finishes a workout and takes it off the home screen', async () => {
        requireRoutine.mockResolvedValue({
            id: 'r2',
            kind: 'workout',
            isActive: true,
            cursor: 2,
        });
        countLogs.mockResolvedValue(3);
        await expect(skipDay('r2')).resolves.toBeUndefined();
        // The time under way is the third.
        expect(countLogs).toHaveBeenCalledWith({
            where: { session: { routineId: 'r2', userId: 'ada', week: 3 } },
        });
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: 'r2', cursor: 2, isActive: true },
            data: {
                cursor: { increment: 1 },
                isActive: false,
                pickedWorkoutId: null,
            },
        });
    });

    // A stale button — finished on another screen, or closed by its last
    // set — must not count the same time twice.
    it('leaves a workout that is no longer under way alone', async () => {
        requireRoutine.mockResolvedValue({
            id: 'r2',
            kind: 'workout',
            isActive: false,
            cursor: 3,
        });
        await expect(skipDay('r2')).resolves.toEqual({
            error: 'This workout is already finished',
        });
        expect(countLogs).not.toHaveBeenCalled();
        expect(updateMany).not.toHaveBeenCalled();
    });

    // Finished on another screen between the read and the write: the guarded
    // write finds nothing to change.
    it('says so when another screen finished it first', async () => {
        requireRoutine.mockResolvedValue({
            id: 'r2',
            kind: 'workout',
            isActive: true,
            cursor: 2,
        });
        countLogs.mockResolvedValue(3);
        updateMany.mockResolvedValue({ count: 0 });
        await expect(skipDay('r2')).resolves.toEqual({
            error: 'This workout is already finished',
        });
    });

    // Nothing logged, nothing done: it is called off, and is not counted.
    it('calls off a workout with nothing logged', async () => {
        requireRoutine.mockResolvedValue({
            id: 'r2',
            kind: 'workout',
            isActive: true,
            cursor: 2,
        });
        countLogs.mockResolvedValue(0);
        await skipDay('r2');
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: 'r2', cursor: 2, isActive: true },
            data: {
                cursor: undefined,
                isActive: false,
                pickedWorkoutId: null,
            },
        });
    });

    // The cursor steps over it later, once it is done; the home screen goes
    // back to the cursor's day.
    it('closes a picked day with its blanks, the cursor left alone', async () => {
        week2('d3');
        updateSessions.mockReturnValue('close');
        updateMany.mockReturnValue('unpick');
        await skipDay('r2');
        expect(updateSessions).toHaveBeenCalledWith({
            where: {
                userId: 'ada',
                workoutId: 'd3',
                week: 2,
                completedAt: null,
            },
            data: { completedAt: expect.any(Date) },
        });
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: 'r2', pickedWorkoutId: 'd3' },
            data: { pickedWorkoutId: null },
        });
        expect(transaction).toHaveBeenCalledWith(['close', 'unpick']);
    });

    // Closed with its blanks, to be taken up again: reading the home screen
    // again is what moves on from it (`todayWorkout`).
    it("closes the cursor's day and leaves the cursor to the home screen", async () => {
        week2();
        updateSessions.mockReturnValue('close');
        await skipDay('r2');
        expect(updateSessions).toHaveBeenCalledWith({
            where: {
                userId: 'ada',
                workoutId: 'd0',
                week: 2,
                completedAt: null,
            },
            data: { completedAt: expect.any(Date) },
        });
        expect(updateMany).not.toHaveBeenCalled();
        expect(transaction).toHaveBeenCalledWith(['close']);
    });
});

/** Five days a week, the cursor on week 2's first: d0 is the day in order. */
const week2 = (pickedWorkoutId: string | null = null) => {
    requireRoutine.mockResolvedValue({
        id: 'r2',
        kind: 'routine',
        isActive: true,
        cursor: 5,
        durationWeeks: 4,
        pickedWorkoutId,
    });
    findWorkouts.mockResolvedValue(
        ['d0', 'd1', 'd2', 'd3', 'd4'].map((id) => ({
            id,
            name: id,
            exercises: [
                { id: 'e1', sets: [{ kind: 'normal', repMode: 'range' }] },
            ],
        }))
    );
};

/** A session of this week on one of `week2`'s days, its one set in or not. */
const session = (
    workoutId: string,
    completedAt: Date | null,
    done: boolean
) => ({
    workoutId,
    completedAt,
    logs: done
        ? [
              {
                  exerciseId: 'e1',
                  slot: '1',
                  weight: 60,
                  reps: 8,
                  effort: 'normal',
              },
          ]
        : [],
});

describe('pickDay', () => {
    it('puts another day of the week on screen, the cursor left alone', async () => {
        week2();
        findSessions.mockResolvedValue([]);
        await expect(pickDay('r2', 'd3')).resolves.toBeUndefined();
        expect(requireRoutine).toHaveBeenCalledWith('r2', 'ada', 'routine');
        expect(findSessions.mock.calls[0][0].where).toEqual({
            userId: 'ada',
            routineId: 'r2',
            week: 2,
        });
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: 'r2', cursor: 5 },
            data: { pickedWorkoutId: 'd3' },
        });
    });

    it("goes back to the order on the cursor's own day", async () => {
        week2('d3');
        findSessions.mockResolvedValue([]);
        await pickDay('r2', 'd0');
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: 'r2', cursor: 5 },
            data: { pickedWorkoutId: null },
        });
    });

    it('refuses a day already done this week', async () => {
        week2();
        findSessions.mockResolvedValue([session('d3', new Date(), true)]);
        await expect(pickDay('r2', 'd3')).resolves.toEqual({
            error: 'That day cannot be trained now',
        });
        expect(updateMany).not.toHaveBeenCalled();
    });

    // Finished with blanks on the cursor, then left open behind it: closed,
    // so it is read before it is taken up again.
    it('takes up a day left incomplete behind the cursor', async () => {
        week2();
        requireRoutine.mockResolvedValue({
            kind: 'routine',
            isActive: true,
            cursor: 7,
            durationWeeks: 4,
            pickedWorkoutId: null,
        });
        findSessions.mockResolvedValue([session('d0', null, false)]);
        await expect(pickDay('r2', 'd0')).resolves.toBeUndefined();
        expect(updateSessions).toHaveBeenCalledWith({
            where: {
                userId: 'ada',
                workoutId: 'd0',
                week: 2,
                completedAt: null,
            },
            data: { completedAt: expect.any(Date) },
        });
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: 'r2', cursor: 7 },
            data: { pickedWorkoutId: 'd0' },
        });
    });

    it('takes up a day closed with its blanks', async () => {
        week2();
        findSessions.mockResolvedValue([session('d3', new Date(), false)]);
        await expect(pickDay('r2', 'd3')).resolves.toBeUndefined();
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: 'r2', cursor: 5 },
            data: { pickedWorkoutId: 'd3' },
        });
    });

    it('refuses a day that is not one of the routine', async () => {
        week2();
        await expect(pickDay('r2', 'other')).resolves.toEqual({
            error: 'That day cannot be trained now',
        });
        expect(updateMany).not.toHaveBeenCalled();
    });

    it('refuses while the day on screen is under way', async () => {
        week2('d2');
        findSessions.mockResolvedValue([session('d2', null, false)]);
        await expect(pickDay('r2', 'd3')).resolves.toEqual({
            error: 'Finish or call off the day under way first',
        });
        expect(updateMany).not.toHaveBeenCalled();
    });
});

describe('skipWeek', () => {
    // Cursor 5 on five days a week is week 2's first: week 3 starts at 10.
    it("moves the cursor to next week's first day and drops a pick", async () => {
        week2('d3');
        countSessions.mockResolvedValue(0);
        await expect(skipWeek('r2')).resolves.toBeUndefined();
        expect(requireRoutine).toHaveBeenCalledWith('r2', 'ada', 'routine');
        // The day on screen is the picked one.
        expect(countSessions.mock.calls[0][0].where).toMatchObject({
            workoutId: 'd3',
            week: 2,
            completedAt: null,
        });
        expect(updateMany).toHaveBeenCalledWith({
            where: { id: 'r2', cursor: 5 },
            data: { cursor: 10, pickedWorkoutId: null },
        });
    });

    it('refuses while the day on screen is under way', async () => {
        week2();
        countSessions.mockResolvedValue(1);
        await expect(skipWeek('r2')).resolves.toEqual({
            error: 'Finish or call off the day under way first',
        });
        expect(updateMany).not.toHaveBeenCalled();
    });

    it('refuses a routine that is over', async () => {
        week2();
        requireRoutine.mockResolvedValue({
            kind: 'routine',
            isActive: true,
            cursor: 20,
            durationWeeks: 4,
            pickedWorkoutId: null,
        });
        await expect(skipWeek('r2')).resolves.toEqual({
            error: 'This routine is already finished',
        });
        expect(updateMany).not.toHaveBeenCalled();
    });
});

describe('renameWorkout', () => {
    // A workout's day carries the workout's name, and is renamed with it.
    it("refuses a workout's day on its own", async () => {
        requireRoutine.mockResolvedValue({ kind: 'workout' });
        const data = new FormData();
        data.set('name', 'Push');
        await expect(renameWorkout('d1', {}, data)).rejects.toThrow(
            'You do not have access to this routine'
        );
    });
});

describe('logPastSet', () => {
    /** `week2`'s plan for any day, read by `logPastSet` before it writes. */
    const pastPlan = () => {
        week2();
        findWorkout.mockResolvedValue({
            exercises: [
                { id: 'e1', sets: [{ kind: 'normal', repMode: 'range' }] },
            ],
        });
        upsertSession.mockResolvedValue({ id: 's9' });
    };

    /** Nothing written, nor any session opened. */
    const expectNoWrites = () => {
        expect(upsertSession).not.toHaveBeenCalled();
        expect(upsertLog).not.toHaveBeenCalled();
    };

    // Only past cells: the day under way and those to come are trained, and
    // fixed, from the home screen.
    it.each([
        ['the day under way', 'd0', 2],
        ['a day still to come', 'd3', 2],
        ['a week still to come', 'd0', 3],
    ])('refuses %s', async (_, workoutId, week) => {
        pastPlan();
        await expect(
            logPastSet(workoutId, week, 'e1', '1', 60, 8)
        ).resolves.toEqual({ error: 'That day cannot be trained now' });
        expectNoWrites();
    });

    // Cursor 7 is week 2, day 3: d0 of week 2 is behind it, but can still be
    // picked and trained again from the home screen.
    it('refuses a day of the week being trained, even one behind', async () => {
        pastPlan();
        requireRoutine.mockResolvedValue({
            id: 'r2',
            kind: 'routine',
            isActive: true,
            cursor: 7,
            durationWeeks: 4,
            pickedWorkoutId: null,
        });
        await expect(logPastSet('d0', 2, 'e1', '1', 60, 8)).resolves.toEqual({
            error: 'That day cannot be trained now',
        });
        expectNoWrites();
    });

    // A day of this week done in full and gone from the home screen is only
    // read there: it is fixed from the history. Cursor 7 is week 2, d2 on
    // screen.
    describe('a day of the week being trained', () => {
        const exercises = [
            { id: 'e1', sets: [{ kind: 'normal', repMode: 'range' }] },
        ];
        const set = { exerciseId: 'e1', slot: '1', weight: 60, reps: 8 };
        const atCursor7 = (pickedWorkoutId: string | null = null) => {
            pastPlan();
            requireRoutine.mockResolvedValue({
                id: 'r2',
                kind: 'routine',
                isActive: true,
                cursor: 7,
                durationWeeks: 4,
                pickedWorkoutId,
            });
        };

        it('fixes one done in full, off the home screen', async () => {
            atCursor7();
            findSessionBy.mockResolvedValue({
                logs: [set],
                workout: { exercises },
            });
            await expect(
                logPastSet('d0', 2, 'e1', '1', 62.5, 8)
            ).resolves.toBeUndefined();
            expect(upsertLog).toHaveBeenCalled();
        });

        it.each([
            ['left with blanks', 'd0', null, []],
            ['on the home screen', 'd2', null, [set]],
            ['picked onto the home screen', 'd0', 'd0', [set]],
        ])('refuses one %s', async (_, workoutId, picked, logs) => {
            atCursor7(picked);
            findSessionBy.mockResolvedValue({ logs, workout: { exercises } });
            await expect(
                logPastSet(workoutId, 2, 'e1', '1', 60, 8)
            ).resolves.toEqual({ error: 'That day cannot be trained now' });
            expectNoWrites();
        });
    });

    it('refuses a set the plan no longer has, opening nothing', async () => {
        pastPlan();
        await expect(logPastSet('d3', 1, 'e1', '2', 60, 8)).resolves.toEqual({
            error: expect.stringMatching(/reload/i),
        });
        expectNoWrites();
    });

    // One write for a blank or a fix alike: a day already trained keeps its
    // session untouched (its `update` changes nothing), and only one never trained gets a new
    // one, marked as filled in so the calendar does not read it as today.
    it('opens a session only for a day never trained', async () => {
        pastPlan();
        await expect(
            logPastSet('d3', 1, 'e1', '1', 60, 8, 'hard')
        ).resolves.toBeUndefined();
        expect(upsertSession.mock.calls[0][0]).toMatchObject({
            where: {
                userId_workoutId_week: {
                    userId: 'ada',
                    workoutId: 'd3',
                    week: 1,
                },
            },
            create: { backfilled: true, completedAt: expect.any(Date) },
        });
        expect(upsertSession.mock.calls[0][0].update).toEqual({ week: 1 });
    });

    // Keyed on the set's slot in its session, so a blank and a fix are the
    // same call, and two screens on one blank cannot both create it.
    it('fills in a blank, or fixes only the numbers of a set already in', async () => {
        pastPlan();
        await expect(
            logPastSet('d3', 1, 'e1', '1', 62.5, 7, 'fail')
        ).resolves.toBeUndefined();
        const { where, create, update } = upsertLog.mock.calls[0][0];
        expect(where).toEqual({
            sessionId_exerciseId_slot: {
                sessionId: 's9',
                exerciseId: 'e1',
                slot: '1',
            },
        });
        expect(create).toMatchObject({
            sessionId: 's9',
            exerciseId: 'e1',
            slot: '1',
            weight: 62.5,
            reps: 7,
            effort: 'fail',
            createdAt: expect.any(Date),
        });
        // A fix keeps when the set was first logged.
        expect(update).toEqual({ weight: 62.5, reps: 7, effort: 'fail' });
    });

    // A workout's times behind the cursor are the ones done.
    it('fills in a workout only up to the times done', async () => {
        pastPlan();
        requireRoutine.mockResolvedValue({
            id: 'r2',
            kind: 'workout',
            isActive: false,
            cursor: 3,
            pickedWorkoutId: null,
        });
        findWorkouts.mockResolvedValue([{ id: 'w' }]);

        await expect(logPastSet('w', 4, 'e1', '1', 60, 8)).resolves.toEqual({
            error: 'That day cannot be trained now',
        });
        await expect(
            logPastSet('w', 3, 'e1', '1', 60, 8)
        ).resolves.toBeUndefined();
    });

    // A week sent by hand is read as the client never would: only a whole
    // number of a week that is over.
    it.each([0, -1, 1.5, Number.NaN])('refuses week %s', async (week) => {
        pastPlan();
        await expect(logPastSet('d3', week, 'e1', '1', 60, 8)).resolves.toEqual(
            { error: 'That day cannot be trained now' }
        );
        expectNoWrites();
    });

    it.each([
        ['a negative weight', -5, 8, 'Invalid weight'],
        ['a weight past the most', 1001, 8, 'Invalid weight'],
        ['no weight at all', Number.NaN, 8, 'Invalid weight'],
        ['no reps', 60, 0, 'Invalid reps'],
        ['part of a rep', 60, 7.5, 'Invalid reps'],
        ['reps past the most', 60, 1001, 'Invalid reps'],
    ])('refuses %s', async (_, weight, reps, error) => {
        pastPlan();
        await expect(
            logPastSet('d3', 1, 'e1', '1', weight, reps)
        ).resolves.toEqual({ error });
        expectNoWrites();
    });

    // Shown on the day, never logged; nor is an exercise of another day.
    it.each([
        ['a preview exercise', [{ id: 'e1', preview: true, sets: [] }]],
        ['an exercise of another day', [{ id: 'e9', sets: [] }]],
    ])('refuses %s', async (_, exercises) => {
        pastPlan();
        findWorkout.mockResolvedValue({ exercises });
        await expect(logPastSet('d3', 1, 'e1', '1', 60, 8)).resolves.toEqual({
            error: 'That exercise is not part of this workout',
        });
        expectNoWrites();
    });

    // Writing is the owner's alone: a routine shared with someone is theirs
    // to read. `requireRoutine` says no by throwing, before anything is read.
    it('writes nothing to a routine that is not the user’s', async () => {
        pastPlan();
        requireRoutine.mockRejectedValue(
            new Error('You do not have access to this routine')
        );
        await expect(logPastSet('d3', 1, 'e1', '1', 60, 8)).rejects.toThrow(
            'You do not have access to this routine'
        );
        expect(requireRoutine).toHaveBeenCalledWith('r2', 'ada');
        expect(findWorkout).not.toHaveBeenCalled();
        expectNoWrites();
    });
});

describe('logSet', () => {
    /** What `logSet` reads: the day's plan, its routine and its session. */
    const dayRead = (routine: object, sessions: object[] = []) =>
        findWorkout.mockResolvedValue({
            exercises: [
                { id: 'e1', sets: [{ kind: 'normal', repMode: 'range' }] },
            ],
            routine: {
                id: 'r2',
                creatorId: 'ada',
                workouts: ['d0', 'd1', 'd2', 'd3', 'd4'].map((id) => ({ id })),
                ...routine,
            },
            sessions,
        });
    /** The cursor on week 2's first day: d0 is the one on screen. */
    const routine = {
        kind: 'routine',
        isActive: true,
        cursor: 5,
        durationWeeks: 4,
        pickedWorkoutId: null,
    };

    // A screen left open after the workout was finished or called off: the
    // closed time stays as it was, and the next one is not opened early.
    it.each([
        ['no longer under way', { isActive: false, cursor: 2 }, 3],
        [
            'at another time than the one under way',
            { isActive: true, cursor: 2 },
            4,
        ],
    ])('refuses a workout %s', async (_, state, week) => {
        dayRead({ kind: 'workout', ...state });
        await expect(logSet('d1', week, 'e1', 's1', 60, 8)).resolves.toEqual({
            error: 'This workout is already finished',
        });
        expect(upsertSession).not.toHaveBeenCalled();
    });

    // A screen left open on a day the home screen has moved on from, or on
    // one it never showed: nothing is written, nor a session opened.
    it.each([
        ['another day of the week', 'd3', 2],
        ['the day of another week', 'd0', 1],
    ])('refuses %s than the one on screen', async (_, workoutId, week) => {
        dayRead(routine);
        await expect(
            logSet(workoutId, week, 'e1', '1', 60, 8)
        ).resolves.toEqual({ error: 'This workout is already finished' });
        expect(upsertSession).not.toHaveBeenCalled();
    });

    // The session is taken as it comes: read without the user or the week, a set
    // would land on someone else's or on a week already trained. The days in any
    // other order would put another one on screen.
    it('reads the session of the user and week, and the days in order', async () => {
        dayRead(routine);
        await logSet('d0', 1, 'e1', '1', 60, 8);
        expect(findWorkout).toHaveBeenCalledWith({
            where: { id: 'd0' },
            include: expect.objectContaining({
                routine: {
                    include: {
                        workouts: expect.objectContaining({
                            orderBy: { order: 'asc' },
                        }),
                    },
                },
                sessions: expect.objectContaining({
                    where: { userId: 'ada', week: 1 },
                }),
            }),
        });
    });

    // The week comes from the client and goes into the query, which throws on
    // one the column cannot hold.
    it.each([NaN, undefined, 1.5, 0, 2 ** 31])(
        'refuses a week of %s without reading anything',
        async (week) => {
            await expect(
                logSet('d0', week as number, 'e1', '1', 60, 8)
            ).resolves.toEqual({ error: 'This workout is already finished' });
            expect(findWorkout).not.toHaveBeenCalled();
        }
    );

    // Logging is the owner's alone, whoever else may read the routine.
    it('writes nothing to a routine that is not the user’s', async () => {
        dayRead({ ...routine, creatorId: 'bob' });
        await expect(logSet('d0', 2, 'e1', '1', 60, 8)).rejects.toThrow(
            'You do not have access to this routine'
        );
        expect(upsertSession).not.toHaveBeenCalled();
        expect(upsertLog).not.toHaveBeenCalled();
    });

    // A workout's time is opened by its first set.
    it('opens the session when there is none yet', async () => {
        dayRead(routine);
        upsertSession.mockResolvedValue({
            id: 's1',
            completedAt: null,
            leftAt: null,
        });
        await expect(
            logSet('d0', 2, 'e1', '1', 60, 8)
        ).resolves.toBeUndefined();
        // Exactly this: an empty `update`, or an `include`, and Prisma no
        // longer opens it atomically (see `openSession`).
        expect(upsertSession).toHaveBeenCalledWith({
            where: {
                userId_workoutId_week: {
                    userId: 'ada',
                    workoutId: 'd0',
                    week: 2,
                },
            },
            create: {
                userId: 'ada',
                routineId: 'r2',
                workoutId: 'd0',
                week: 2,
            },
            update: { week: 2 },
        });
        expect(upsertLog).toHaveBeenCalled();
    });

    // Another screen opened the day, logged its set and closed it in between:
    // what it wrote counts, so this is a fix and not a closed day.
    it('counts what another screen logged while the day was opened', async () => {
        dayRead(routine);
        upsertSession.mockResolvedValue({
            id: 's1',
            completedAt: new Date('2026-10-01T10:00:00Z'),
            leftAt: null,
        });
        findLogs.mockResolvedValue(session('d0', null, true).logs);
        await expect(
            logSet('d0', 2, 'e1', '1', 62.5, 8)
        ).resolves.toBeUndefined();
        expect(findLogs).toHaveBeenCalledWith({ where: { sessionId: 's1' } });
        expect(upsertLog).toHaveBeenCalled();
        expect(updateSession).not.toHaveBeenCalled();
    });

    /** `routine`'s d0, on screen and started, with its one set in or not. */
    const onScreen = (
        state: {
            completedAt?: Date | null;
            leftAt?: Date | null;
            loggedAt?: Date;
        } = {}
    ) => {
        const logs = state.loggedAt
            ? [
                  {
                      ...session('d0', null, true).logs[0],
                      createdAt: state.loggedAt,
                  },
              ]
            : [];
        dayRead(routine, [
            {
                id: 's1',
                completedAt: state.completedAt ?? null,
                leftAt: state.leftAt ?? null,
                logs,
            },
        ]);
    };

    it('closes the day with its last set', async () => {
        onScreen();
        await expect(
            logSet('d0', 2, 'e1', '1', 60, 8)
        ).resolves.toBeUndefined();
        expect(upsertSession).not.toHaveBeenCalled();
        expect(upsertLog).toHaveBeenCalled();
        expect(updateSession).toHaveBeenCalledWith({
            where: { id: 's1' },
            data: { completedAt: expect.any(Date) },
        });
    });

    // Done in full and still on screen: a set can be put right, and the day
    // keeps when it was done.
    it('takes a fix to a day done in full while it is on screen', async () => {
        const done = new Date('2026-10-01T10:00:00Z');
        onScreen({ completedAt: done, loggedAt: done });
        await expect(
            logSet('d0', 2, 'e1', '1', 62.5, 8)
        ).resolves.toBeUndefined();
        expect(upsertLog).toHaveBeenCalledWith(
            expect.objectContaining({
                update: { weight: 62.5, reps: 8, effort: 'normal' },
            })
        );
        expect(updateSession).not.toHaveBeenCalled();
    });

    // Closed with its blanks: it is taken up again before anything goes in.
    it('refuses a day closed with its blanks', async () => {
        onScreen({ completedAt: new Date('2026-10-01T10:00:00Z') });
        await expect(logSet('d0', 2, 'e1', '1', 60, 8)).resolves.toEqual({
            error: 'This workout is already finished',
        });
        expect(upsertLog).not.toHaveBeenCalled();
    });

    // What a day taken up again had when it was left is kept as it was.
    it('refuses a set logged before the day was left', async () => {
        onScreen({
            leftAt: new Date('2026-10-01T10:00:00Z'),
            loggedAt: new Date('2026-10-01T09:30:00Z'),
        });
        await expect(logSet('d0', 2, 'e1', '1', 70, 8)).resolves.toEqual({
            error: 'This set was logged before and cannot be changed',
        });
    });
});

describe('startDay', () => {
    // The session is what says the day was started, so it outlives the app.
    it('opens the session for the day', async () => {
        await startDay('d1', 3);
        expect(requireRoutine).toHaveBeenCalledWith('r2', 'ada', 'routine');
        expect(upsertSession).toHaveBeenCalledWith(
            expect.objectContaining({
                create: {
                    userId: 'ada',
                    routineId: 'r2',
                    workoutId: 'd1',
                    week: 3,
                },
            })
        );
    });
});

describe('startDay', () => {
    const left = new Date('2026-10-01T10:00:00Z');
    /** `week2`'s d1, closed: its one set in or not. */
    const closed = (done: boolean) => ({
        id: 's1',
        completedAt: left,
        logs: session('d1', left, done).logs,
        workout: {
            exercises: [
                { id: 'e1', sets: [{ kind: 'normal', repMode: 'range' }] },
            ],
        },
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    // Taken up on a later day, when it was left is kept: what it had by then
    // stays as it was.
    it('opens a picked day again, keeping when it was left', async () => {
        vi.setSystemTime(new Date('2026-10-03T10:00:00Z'));
        week2('d1');
        findSessionBy.mockResolvedValue(closed(false));
        await expect(
            startDay('d1', 2, 'Europe/Madrid')
        ).resolves.toBeUndefined();
        expect(updateSessions).toHaveBeenCalledWith({
            where: { id: 's1', completedAt: left },
            data: { leftAt: left, completedAt: null },
        });
        expect(upsertSession).not.toHaveBeenCalled();
    });

    // Taken up the day it was left, it is the same sitting: what it had
    // stays open to a fix.
    it('opens a day taken up the day it was left with all it had', async () => {
        vi.setSystemTime(new Date('2026-10-01T18:00:00Z'));
        week2('d1');
        findSessionBy.mockResolvedValue(closed(false));
        await startDay('d1', 2, 'Europe/Madrid');
        expect(updateSessions).toHaveBeenCalledWith({
            where: { id: 's1', completedAt: left },
            data: { completedAt: null },
        });
    });

    // The calendar day is the user's: 22:00 and 02:00 the next day in UTC
    // are one evening in New York.
    it("tells the day by the user's time zone", async () => {
        vi.setSystemTime(new Date('2026-10-02T02:00:00Z'));
        week2('d1');
        findSessionBy.mockResolvedValue({
            ...closed(false),
            completedAt: new Date('2026-10-01T22:00:00Z'),
        });
        await startDay('d1', 2, 'America/New_York');
        expect(updateSessions.mock.calls[0][0].data).toEqual({
            completedAt: null,
        });
    });

    // A stale button, or a week behind: the closed session stays as it was.
    it.each([
        ['done in full', true, 2],
        ['of another week', false, 1],
    ])('leaves a day %s closed', async (_, done, week) => {
        week2('d1');
        findSessionBy.mockResolvedValue(closed(done));
        await expect(startDay('d1', week)).resolves.toEqual({
            error: 'That day cannot be trained now',
        });
        expect(updateSessions).not.toHaveBeenCalled();
        expect(upsertSession).not.toHaveBeenCalled();
    });
});

describe('cancelDay', () => {
    // A set logged from another screen keeps the day under way.
    it('drops the session only while nothing is logged in it', async () => {
        await cancelDay('d1', 3);
        expect(deleteSessions).toHaveBeenCalledWith({
            where: {
                userId: 'ada',
                workoutId: 'd1',
                week: 3,
                completedAt: null,
                logs: { none: {} },
            },
        });
    });

    // Taken up again with nothing new: closed again as it was left.
    it('closes a day taken up again with only what it had', async () => {
        const left = new Date('2026-10-01T10:00:00Z');
        findSession.mockResolvedValue({ id: 's1', leftAt: left });
        await cancelDay('d1', 3);
        expect(updateSessions).toHaveBeenCalledWith({
            where: {
                id: 's1',
                completedAt: null,
                logs: { none: { createdAt: { gt: left } } },
            },
            data: { completedAt: left },
        });
        expect(deleteSessions).not.toHaveBeenCalled();
    });

    // Nothing was called off: the user is told rather than shown a toast that
    // says it was.
    it('says so when a set got in first', async () => {
        deleteSessions.mockResolvedValue({ count: 0 });
        await expect(cancelDay('d1', 3)).resolves.toEqual({
            error: 'This workout already has sets logged',
        });
    });
});

describe('createWorkout', () => {
    const form = (name: string) => {
        const data = new FormData();
        data.set('name', name);
        return data;
    };

    it('makes an open-ended workout with its one day', async () => {
        create.mockResolvedValue({ id: 'w9' });
        await expect(createWorkout({}, form(' Legs '))).rejects.toThrow(
            'redirect /workouts/w9'
        );
        expect(create).toHaveBeenCalledWith({
            data: {
                name: 'Legs',
                kind: 'workout',
                durationWeeks: null,
                creatorId: 'ada',
                workouts: { create: { name: 'Legs', order: 0 } },
            },
        });
    });

    it('asks for a name', async () => {
        await expect(createWorkout({}, form('  '))).resolves.toEqual({
            error: 'Give the workout a name',
        });
        expect(create).not.toHaveBeenCalled();
    });
});

describe('sendRoutine', () => {
    // Everyone asked for is still there, unless a test says otherwise.
    beforeEach(() => {
        findUsers
            .mockReset()
            .mockImplementation(async ({ where }) =>
                where.id.in.map((id: string) => ({ id }))
            );
    });

    it.each([
        ['nobody', []],
        ['more than fit', Array.from({ length: 21 }, (_, i) => `u${i}`)],
        ['something that is no list', 'bob' as unknown as string[]],
    ])('refuses %s', async (_, ids) => {
        routineDetail.mockResolvedValue(plan('routine'));
        await expect(sendRoutine('r2', ids, false)).resolves.toEqual({
            error: 'Choose between 1 and 20 people',
        });
        expect(upsertRequest).not.toHaveBeenCalled();
    });

    it('asks someone named twice only once', async () => {
        routineDetail.mockResolvedValue(plan('routine'));
        await sendRoutine('r2', ['bob', 'bob'], false);
        expect(upsertRequest).toHaveBeenCalledTimes(1);
    });

    it('sends to nobody, and says who, when an account is gone', async () => {
        routineDetail.mockResolvedValue(plan('routine'));
        findUsers.mockResolvedValue([{ id: 'bob' }]);
        await expect(
            sendRoutine('r2', ['bob', 'cleo'], false)
        ).resolves.toEqual({ error: expect.any(String), gone: ['cleo'] });
        expect(upsertRequest).not.toHaveBeenCalled();
    });

    // A workout has no people: its copy is the recipient's alone, whatever
    // the form asked for.
    it('never adds the sender to a sent workout', async () => {
        routineDetail.mockResolvedValue(plan('workout'));
        await sendRoutine('r2', ['bob'], true);
        expect(upsertRequest.mock.calls[0][0]).toMatchObject({
            create: { kind: 'send', recipientId: 'bob', addSender: false },
            update: { addSender: false },
        });
    });

    it('keeps the member choice on a routine', async () => {
        routineDetail.mockResolvedValue(plan('routine'));
        await sendRoutine('r2', ['bob'], true);
        expect(upsertRequest.mock.calls[0][0]).toMatchObject({
            create: { addSender: true },
        });
    });

    it('asks everyone at once, in one transaction', async () => {
        routineDetail.mockResolvedValue(plan('routine'));
        upsertRequest.mockImplementation(({ create }) => create.recipientId);
        await sendRoutine('r2', ['bob', 'cleo'], false);
        expect(transaction).toHaveBeenCalledWith(['bob', 'cleo']);
    });

    it('sends to nobody when the sender is among them', async () => {
        routineDetail.mockResolvedValue(plan('routine'));
        await expect(sendRoutine('r2', ['bob', 'ada'], false)).resolves.toEqual(
            { error: expect.any(String) }
        );
        expect(upsertRequest).not.toHaveBeenCalled();
    });
});

describe('duplicateRoutine', () => {
    // The copy is a workout of its own, its day under the copy's name, and it
    // opens among the workouts.
    it('copies a workout as a workout', async () => {
        routineDetail.mockResolvedValue({ ...plan('workout'), name: 'Legs' });
        create.mockResolvedValue({ id: 'w9' });

        await expect(duplicateRoutine('r2')).rejects.toThrow(
            'redirect /workouts/w9'
        );
        const { data } = create.mock.calls[0][0];
        expect(data).toMatchObject({
            name: 'Legs (copy)',
            kind: 'workout',
            durationWeeks: null,
            creatorId: 'ada',
        });
        expect(data.workouts.create[0].name).toBe('Legs (copy)');
    });
});

describe('saveRoutine', () => {
    // Someone else's public workout, kept: it lands among the workouts.
    it('keeps a copy of a public workout as a workout', async () => {
        routineDetail.mockResolvedValue({
            ...plan('workout'),
            name: 'Legs',
            creatorId: 'bob',
            isPublic: true,
        });
        create.mockResolvedValue({ id: 'w7' });

        await expect(saveRoutine('r2')).rejects.toThrow(
            'redirect /workouts/w7'
        );
        expect(create.mock.calls[0][0].data).toMatchObject({
            name: 'Legs',
            kind: 'workout',
            creatorId: 'ada',
        });
    });

    // Left public by an edit from before incomplete plans were taken back.
    it('copies an incomplete public routine for its members only', async () => {
        routineDetail.mockResolvedValue({
            ...plan('routine'),
            creatorId: 'bob',
            isPublic: true,
            workouts: [{ name: 'Day', order: 0, exercises: [] }],
        });
        create.mockResolvedValue({ id: 'r7' });

        expect((await saveRoutine('r2'))?.error).toBeTruthy();
        expect(create).not.toHaveBeenCalled();

        isMember.mockResolvedValue(true);
        await expect(saveRoutine('r2')).rejects.toThrow(
            'redirect /routines/r7'
        );
    });
});

describe('reorderWorkouts', () => {
    beforeEach(() => {
        findWorkouts.mockResolvedValue([
            { id: 'w1' },
            { id: 'w2' },
            { id: 'w3' },
        ]);
        updateWorkout.mockImplementation((args: unknown) => args);
    });

    // The cursor walks the days by their order, so they move only before the
    // routine has started — the same guard adding or deleting one goes through.
    it('asks for a routine not yet started', async () => {
        requireUnstarted.mockRejectedValue(new Error('started'));
        await expect(reorderWorkouts('r2', ['w2', 'w1', 'w3'])).rejects.toThrow(
            'started'
        );
        expect(transaction).not.toHaveBeenCalled();
    });

    it('numbers every day 0..n-1 in the order given, in one go', async () => {
        await reorderWorkouts('r2', ['w3', 'w1', 'w2']);
        expect(requireUnstarted).toHaveBeenCalledWith('r2', 'ada');
        expect(transaction).toHaveBeenCalledWith([
            { where: { id: 'w3' }, data: { order: 0 } },
            { where: { id: 'w1' }, data: { order: 1 } },
            { where: { id: 'w2' }, data: { order: 2 } },
        ]);
    });

    // A day added or deleted from another screen since the list was drawn:
    // the whole order is turned away rather than half of it saved.
    it("turns away a list that is not the routine's days exactly", async () => {
        for (const ids of [
            ['w1', 'w2'],
            ['w1', 'w2', 'w9'],
            ['w1', 'w1', 'w2'],
            ['w1', 'w2', 'w3', 'w4'],
        ])
            await expect(reorderWorkouts('r2', ids)).rejects.toThrow();
        expect(transaction).not.toHaveBeenCalled();
    });
});

describe('setRoutineVisibility', () => {
    const mine = { ...plan('routine'), creatorId: 'ada' };

    it('publishes a complete plan', async () => {
        routineDetail.mockResolvedValue(mine);

        expect(await setRoutineVisibility('r2', true)).toEqual({ ok: true });
        expect(update).toHaveBeenCalledWith({
            where: { id: 'r2' },
            data: { isPublic: true },
        });
    });

    it('refuses to publish an incomplete one, but always hides it', async () => {
        routineDetail.mockResolvedValue({ ...mine, workouts: [] });

        expect(await setRoutineVisibility('r2', true)).toEqual({
            error: 'Complete it before making it public',
        });
        expect(update).not.toHaveBeenCalled();

        expect(await setRoutineVisibility('r2', false)).toEqual({ ok: true });
    });

    it('writes nothing to a routine that is not the user’s', async () => {
        routineDetail.mockResolvedValue({ ...mine, creatorId: 'eve' });

        await expect(setRoutineVisibility('r2', true)).rejects.toThrow();
        expect(update).not.toHaveBeenCalled();
    });
});

describe('an edit to a public plan', () => {
    const form = (fields: Record<string, string>) => {
        const data = new FormData();
        for (const [key, value] of Object.entries(fields)) data.set(key, value);
        return data;
    };
    // What the day holds is read back through `routineDetail`, which each test
    // answers for: this only has to be a plan the server can read.
    const saved = JSON.stringify([
        {
            id: null,
            name: 'Squat',
            sets: [
                { kind: 'normal', mode: 'range', repMin: '8', repMax: '10' },
            ],
        },
    ]);
    const edits = {
        'saving a day': () =>
            saveExercises({}, form({ workoutId: 'd1', plan: saved })),
        'adding a day': () =>
            addWorkout({}, form({ routineId: 'r2', name: 'Legs' })),
        'deleting a day': () => deleteWorkout('d1'),
    };
    const hidden = { where: { id: 'r2' }, data: { isPublic: false } };

    const stands = (kind: string, isPublic: boolean, complete: boolean) => {
        const routine = { id: 'r2', kind, isPublic, isActive: false };
        requireRoutine.mockResolvedValue(routine);
        requireUnstarted.mockResolvedValue(routine);
        routineDetail.mockResolvedValue({
            ...plan(kind),
            isPublic,
            ...(complete ? {} : { workouts: [{ exercises: [] }] }),
        });
    };

    it.each(Object.entries(edits))(
        '%s takes it back to private if that leaves it incomplete',
        async (_, edit) => {
            stands('routine', true, false);

            expect((await edit()).notice).toBe(
                'The routine is incomplete, so it is now private'
            );
            expect(update).toHaveBeenCalledWith(hidden);
        }
    );

    it.each(Object.entries(edits))(
        '%s leaves it public while it is complete',
        async (_, edit) => {
            stands('routine', true, true);

            const { ok, notice } = await edit();
            expect(ok).toBe(true);
            expect(notice).toBeUndefined();
            expect(update).not.toHaveBeenCalled();
        }
    );

    it('says it of a workout in its own words', async () => {
        stands('workout', true, false);

        expect((await edits['saving a day']()).notice).toBe(
            'The workout is incomplete, so it is now private'
        );
    });

    it('has nothing to say of a private one', async () => {
        stands('routine', false, false);

        expect((await edits['saving a day']()).notice).toBeUndefined();
        expect(update).not.toHaveBeenCalled();
    });
});
