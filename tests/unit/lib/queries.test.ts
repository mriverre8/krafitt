import {
    followList,
    isFollowing,
    routineHistory,
    countPublicPlans,
    countRequests,
    requestsOf,
    publicPlansOf,
    routinesOf,
    countSharedRoutines,
    countSharingOwners,
    sharedRoutinesOf,
    sharingOwners,
    todayWorkout,
    trainingDays,
} from '@/lib/queries';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const findFollows = vi.fn();
const findFollow = vi.fn();
const findRoutine = vi.fn();
const findSessions = vi.fn();
const findActive = vi.fn();
const findRoutines = vi.fn();
const countRoutineRows = vi.fn();
const moveRoutine = vi.fn();
const findSession = vi.fn();
const closeSession = vi.fn();
const transaction = vi.fn();
const findRequests = vi.fn();
const countRequestRows = vi.fn();
const findUsers = vi.fn();
const countUsers = vi.fn();

vi.mock('@/lib/db', () => ({
    prisma: {
        follow: {
            findMany: (...args: unknown[]) => findFollows(...args),
            findUnique: (...args: unknown[]) => findFollow(...args),
        },
        routine: {
            findUnique: (...args: unknown[]) => findRoutine(...args),
            findFirst: (...args: unknown[]) => findActive(...args),
            findMany: (...args: unknown[]) => findRoutines(...args),
            updateMany: (...args: unknown[]) => moveRoutine(...args),
            count: (...args: unknown[]) => countRoutineRows(...args),
        },
        user: {
            findMany: (...args: unknown[]) => findUsers(...args),
            count: (...args: unknown[]) => countUsers(...args),
        },
        workoutSession: {
            findMany: (...args: unknown[]) => findSessions(...args),
            findUnique: (...args: unknown[]) => findSession(...args),
            updateMany: (...args: unknown[]) => closeSession(...args),
        },
        routineRequest: {
            findMany: (...args: unknown[]) => findRequests(...args),
            count: (...args: unknown[]) => countRequestRows(...args),
        },
        $transaction: (...args: unknown[]) => transaction(...args),
    },
}));

const ada = { id: 'ada', name: 'Ada', username: 'ada', image: null };
const bob = { id: 'bob', name: 'Bob', username: 'bob', image: null };

/** Ada's routine: one day, one exercise of two working sets. */
const routine = {
    id: 'r1',
    creatorId: 'ada',
    workouts: [
        {
            id: 'w1',
            exercises: [
                {
                    id: 'e1',
                    sets: [
                        { kind: 'normal', repMode: 'range' },
                        { kind: 'normal', repMode: 'range' },
                    ],
                },
            ],
        },
    ],
};

beforeEach(() => {
    findFollows
        .mockReset()
        .mockResolvedValue([{ follower: ada, following: bob }]);
    findFollow.mockReset().mockResolvedValue(null);
    findRoutine.mockReset().mockResolvedValue(routine);
    findSessions.mockReset().mockResolvedValue([]);
});

const page = { skip: 0, take: 10 };

describe('followList', () => {
    // The two tabs read the same table from opposite ends, and getting the end
    // wrong would quietly show a profile its own follows back.
    it('asks for the rows pointing at the user, and lists who sent them', async () => {
        await expect(followList('bob', 'followers', page)).resolves.toEqual([
            ada,
        ]);
        expect(findFollows.mock.calls[0][0]).toMatchObject({
            where: { followingId: 'bob' },
            skip: 0,
            take: 10,
        });
    });

    it('asks for the rows the user sent, and lists who they point at', async () => {
        await expect(followList('ada', 'following', page)).resolves.toEqual([
            bob,
        ]);
        expect(findFollows.mock.calls[0][0]).toMatchObject({
            where: { followerId: 'ada' },
        });
    });
});

describe('isFollowing', () => {
    it('is false when there is no row', async () => {
        await expect(isFollowing('ada', 'bob')).resolves.toBe(false);
    });

    it('is true when there is one', async () => {
        findFollow.mockResolvedValue({ followerId: 'ada' });
        await expect(isFollowing('ada', 'bob')).resolves.toBe(true);
        expect(findFollow.mock.calls[0][0]).toMatchObject({
            where: {
                followerId_followingId: {
                    followerId: 'ada',
                    followingId: 'bob',
                },
            },
        });
    });
});

describe('routineHistory', () => {
    // The point of the whole thing: a member opening the history reads the
    // numbers of whoever trains the routine, never their own blank. Nothing
    // about who is looking reaches this function, which is what makes that
    // impossible to get wrong later.
    it('reads the log of whoever the routine belongs to', async () => {
        await routineHistory('r1');
        expect(findSessions).toHaveBeenCalledWith(
            expect.objectContaining({
                where: { routineId: 'r1', userId: 'ada' },
                include: { logs: true },
            })
        );
    });

    it('answers with nothing for a routine that is not there', async () => {
        findRoutine.mockResolvedValue(null);
        await expect(routineHistory('r1')).resolves.toBeNull();
        expect(findSessions).not.toHaveBeenCalled();
    });

    // Weeks are filed by day and then by week, so the history can draw a week
    // nobody trained: the plan says which sets it would have been. A log is
    // stored by slot and lands on wherever that set sits in the plan now.
    it('files every session under its day and week', async () => {
        findSessions.mockResolvedValue([
            {
                workoutId: 'w1',
                week: 2,
                completedAt: null,
                logs: [
                    {
                        exerciseId: 'e1',
                        slot: '2',
                        weight: 60,
                        reps: 8,
                        effort: 'hard',
                    },
                ],
            },
        ]);
        const history = await routineHistory('r1');
        expect(history?.byDay).toEqual({
            w1: { 2: { e1: { 1: { weight: 60, reps: 8, effort: 'hard' } } } },
        });
    });

    // An archived exercise keeps its logs for when it is named again, but the
    // history only draws what is being trained.
    it('reads only the exercises in the plan', async () => {
        await routineHistory('r1');
        expect(findRoutine.mock.calls[0][0]).toMatchObject({
            include: {
                workouts: {
                    include: { exercises: { where: { archived: false } } },
                },
            },
        });
    });

    /** A day of `routine`: both sets of e1 in, logged at the times given. */
    const day = (
        week: number,
        times: {
            startedAt: Date;
            completedAt: Date | null;
            logged: [Date, Date];
            leftAt?: Date;
            backfilled?: boolean;
        }
    ) => ({
        workoutId: 'w1',
        week,
        startedAt: times.startedAt,
        completedAt: times.completedAt,
        leftAt: times.leftAt ?? null,
        backfilled: times.backfilled ?? false,
        logs: times.logged.map((createdAt, i) => ({
            exerciseId: 'e1',
            slot: String(i + 1),
            weight: 60,
            reps: 8,
            effort: 'normal',
            createdAt,
        })),
    });
    const at = (minutes: number) => new Date(Date.UTC(2026, 0, 5, 10, minutes));

    // A session opened from the history is dated when it was written down:
    // the export leaves it undated, and it says nothing of how long a day takes.
    it('neither dates nor times a day filled in from the history', async () => {
        findSessions.mockResolvedValue([
            day(1, {
                startedAt: at(0),
                completedAt: at(45),
                logged: [at(10), at(40)],
            }),
            day(2, {
                startedAt: at(0),
                completedAt: at(0),
                logged: [at(0), at(1)],
                backfilled: true,
            }),
        ]);
        const history = await routineHistory('r1');
        expect(history?.startedOn).toEqual({ w1: { 1: at(0) } });
        expect(history?.timings).toEqual([
            { workoutId: 'w1', startedAt: at(0), completedAt: at(45) },
        ]);
        // Its sets are still the week's.
        expect(history?.byDay.w1[2].e1).toEqual({
            0: { weight: 60, reps: 8, effort: 'normal' },
            1: { weight: 60, reps: 8, effort: 'normal' },
        });
    });

    // Trained in part and closed, then its blank filled in from the history:
    // complete now, but its start and end are the half sitting's.
    it('does not time a day whose blanks were filled in after it closed', async () => {
        findSessions.mockResolvedValue([
            day(1, {
                startedAt: at(0),
                completedAt: at(20),
                logged: [at(15), at(50)],
            }),
        ]);
        const history = await routineHistory('r1');
        expect(history?.timings).toEqual([]);
        // It keeps the date it was trained on.
        expect(history?.startedOn).toEqual({ w1: { 1: at(0) } });
    });

    // A fix after the last set keeps the set's `createdAt`: still one sitting.
    it('times a day done in one sitting, its last set at its close', async () => {
        findSessions.mockResolvedValue([
            day(1, {
                startedAt: at(0),
                completedAt: at(40),
                logged: [at(10), at(40)],
            }),
        ]);
        const history = await routineHistory('r1');
        expect(history?.timings).toEqual([
            { workoutId: 'w1', startedAt: at(0), completedAt: at(40) },
        ]);
    });

    // The one read that grows with every set logged: joined, it is the slowest.
    it('reads the logged sets without joining them', async () => {
        await routineHistory('r1');
        expect(findSessions.mock.calls[0][0]).toMatchObject({
            relationLoadStrategy: 'query',
            include: { logs: true },
        });
    });
});

describe('trainingDays', () => {
    // The calendar reads when a day was trained: one filled in from the history
    // was trained on a day nobody wrote down.
    it('leaves out the days filled in from the history', async () => {
        const from = new Date(Date.UTC(2026, 0, 1));
        await trainingDays('ada', from);
        expect(findSessions.mock.calls[0][0]).toMatchObject({
            where: {
                userId: 'ada',
                startedAt: { gte: from },
                backfilled: false,
            },
        });
    });

    it('counts the sets of each day, skipping sessions with none', async () => {
        findSessions.mockResolvedValue([
            {
                startedAt: new Date(Date.UTC(2026, 0, 5, 9)),
                _count: { logs: 3 },
            },
            {
                startedAt: new Date(Date.UTC(2026, 0, 5, 18)),
                _count: { logs: 2 },
            },
            {
                startedAt: new Date(Date.UTC(2026, 0, 6, 9)),
                _count: { logs: 0 },
            },
        ]);
        const days = await trainingDays('ada', new Date(Date.UTC(2026, 0, 1)));
        expect(Object.values(days)).toEqual([5]);
    });
});

describe('routinesOf', () => {
    // The routines pages and the profile call it bare: workouts must not show
    // up on them.
    it('lists routines unless asked for workouts', async () => {
        findRoutines.mockReset().mockResolvedValue([]);
        await routinesOf('ada');
        expect(findRoutines.mock.calls[0][0].where).toMatchObject({
            creatorId: 'ada',
            kind: 'routine',
        });
        await routinesOf('ada', { kind: 'workout' });
        expect(findRoutines.mock.calls[1][0].where).toMatchObject({
            kind: 'workout',
        });
    });

    it.each([
        ['traccion', ['r1']],
        ['TRACCIÓN', ['r1']],
        ['50%', ['r2']],
        ['_', []],
    ])('finds "%s" by name, accents or not', async (q, ids) => {
        findRoutines.mockReset().mockResolvedValue([
            { id: 'r1', name: 'Tracción' },
            { id: 'r2', name: 'Legs 50%' },
        ]);
        await routinesOf('ada', { q, kind: 'workout' });

        const where = { creatorId: 'ada', kind: 'workout' };
        expect(findRoutines.mock.calls[0][0].where).toEqual(where);
        expect(findRoutines.mock.lastCall![0].where).toEqual({
            ...where,
            id: { in: ids },
        });
    });
});

// What a plan is still missing is worked out from these rows: a field left out
// of the query is a hole nobody reports.
describe('the plan a list reads', () => {
    beforeEach(() => findRoutines.mockResolvedValue([]));

    it.each([
        ['routinesOf', routinesOf],
        [
            'publicPlansOf',
            (id: string) => publicPlansOf(id, { skip: 0, take: 10 }),
        ],
    ])('%s brings every field a set is judged by', async (_, query) => {
        await query('ada');

        const [{ include }] = findRoutines.mock.lastCall!;
        expect(include.workouts.select.exercises.select.sets.select).toEqual({
            repMode: true,
            repMin: true,
            repMax: true,
            kind: true,
            value: true,
            technique: true,
        });
    });
});

describe('publicPlansOf', () => {
    it('asks for what that person made public, of either kind', async () => {
        findRoutines.mockResolvedValue([]);
        await publicPlansOf('ada', { skip: 10, take: 10 });

        expect(findRoutines.mock.lastCall![0]).toMatchObject({
            where: { creatorId: 'ada', isPublic: true },
            skip: 10,
            take: 10,
        });
    });

    // A page too many would tell a stranger how many private ones there are.
    it('is counted by the same plans it lists', async () => {
        findRoutines.mockResolvedValue([]);
        await publicPlansOf('ada', { skip: 0, take: 10 });
        await countPublicPlans('ada');

        expect(countRoutineRows.mock.lastCall![0].where).toEqual(
            findRoutines.mock.lastCall![0].where
        );
    });
});

describe('the search on shared routines', () => {
    const shared = [
        {
            id: 'r1',
            name: 'Tracción',
            creator: { name: 'María López', username: 'mrb_92' },
        },
        {
            id: 'r2',
            name: 'Legs 50%',
            creator: { name: 'Bob', username: 'mrbx92' },
        },
    ];
    const page = { skip: 0, take: 10 };

    beforeEach(() => {
        findRoutines.mockReset().mockResolvedValue(shared);
        findUsers.mockReset().mockResolvedValue([]);
        countUsers.mockReset().mockResolvedValue(0);
        countRoutineRows.mockReset().mockResolvedValue(0);
    });

    it.each([
        ['maria', 'person', ['r1']],
        ['LÓPEZ', 'person', ['r1']],
        ['traccion', 'routine', ['r1']],
        ['maria', 'routine', []],
        ['@MRB', 'username', ['r1', 'r2']],
        ['maria', undefined, ['r1']],
        ['traccion', undefined, ['r1']],
        ['bob', undefined, ['r2']],
        // As typed: no wildcards, and nothing left over that is in everyone.
        ['mrb_92', 'username', ['r1']],
        ['%', undefined, ['r2']],
        ['@', undefined, []],
        ['\u0301', undefined, []],
    ] as const)('finds "%s" by %s', async (q, by, ids) => {
        await sharingOwners('ada', page, q, by);
        await countSharingOwners('ada', q, by);

        // Still only what was shared with them, and the same for the count.
        const some = {
            members: { some: { userId: 'ada' } },
            id: { in: ids },
        };
        expect(findUsers.mock.lastCall![0].where.routines.some).toEqual(some);
        expect(countUsers.mock.lastCall![0].where.routines.some).toEqual(some);
    });

    // Nobody is shown an owner's email: a match on it would give it away.
    it('never reads the email', async () => {
        await sharingOwners('ada', page, 'maria');
        expect(JSON.stringify(findRoutines.mock.lastCall)).not.toContain(
            'email'
        );
    });

    it("looks through one owner's by the routine's name alone", async () => {
        const where = {
            creatorId: 'maria',
            members: { some: { userId: 'ada' } },
            id: { in: ['r1'] },
        };
        await sharedRoutinesOf('ada', 'maria', page, 'traccion');
        expect(findRoutines.mock.lastCall![0].where).toEqual(where);
        await countSharedRoutines('ada', 'maria', 'traccion');
        expect(countRoutineRows.mock.lastCall![0].where).toEqual(where);
    });

    it('reads nothing first when there is no search', async () => {
        await sharingOwners('ada', page);
        expect(findRoutines).not.toHaveBeenCalled();
    });
});

describe('todayWorkout', () => {
    /** One day of one exercise of one set, done twice before and on the
        home screen for the third time. */
    const active = (kind: string) => ({
        id: 'r1',
        kind,
        isActive: true,
        cursor: 2,
        durationWeeks: null,
        workouts: [
            {
                id: 'w1',
                name: 'Legs',
                exercises: [
                    {
                        id: 'e1',
                        sets: [{ kind: 'normal', repMode: 'range' }],
                    },
                ],
            },
        ],
    });

    beforeEach(() => {
        findActive.mockReset();
        findSessions.mockResolvedValue([]);
        // Its one set is in: this time is over.
        findSession.mockReset().mockResolvedValue({
            id: 's3',
            workoutId: 'w1',
            completedAt: null,
            logs: [
                {
                    exerciseId: 'e1',
                    slot: '1',
                    weight: 60,
                    reps: 8,
                    effort: 'normal',
                },
            ],
        });
        moveRoutine.mockReset().mockReturnValue('move');
        closeSession.mockReset().mockReturnValue('close');
        transaction.mockReset().mockResolvedValue([]);
    });

    it('takes a finished workout off the home screen', async () => {
        findActive.mockResolvedValue(active('workout'));

        await expect(todayWorkout('ada')).resolves.toBeNull();
        expect(findSession.mock.calls[0][0].where).toEqual({
            userId_workoutId_week: { userId: 'ada', workoutId: 'w1', week: 3 },
        });
        expect(moveRoutine).toHaveBeenCalledWith({
            where: { id: 'r1', cursor: 2, isActive: true },
            data: {
                cursor: { increment: 1 },
                isActive: false,
                pickedWorkoutId: null,
            },
        });
        expect(transaction).toHaveBeenCalledWith(['close', 'move']);
        // No next time is put in its place.
        expect(findActive).toHaveBeenCalledTimes(1);
    });

    it('moves a routine on to its next day and stays on it', async () => {
        findActive
            .mockResolvedValueOnce(active('routine'))
            .mockResolvedValueOnce(null);

        await todayWorkout('ada');
        expect(moveRoutine).toHaveBeenCalledWith({
            where: { id: 'r1', cursor: 2 },
            data: { cursor: { increment: 1 }, pickedWorkoutId: null },
        });
        expect(findActive).toHaveBeenCalledTimes(2);
    });

    // Two days a week, the cursor on week 2's last.
    const lastDay = () => {
        const routine = active('routine');
        return {
            ...routine,
            cursor: 3,
            pickedWorkoutId: null,
            workouts: [
                routine.workouts[0],
                { ...routine.workouts[0], id: 'w2', name: 'Push' },
            ],
        };
    };
    const w1 = (logs: unknown[]) => ({
        workoutId: 'w1',
        completedAt: new Date(),
        logs,
    });

    // The week still has a day to take up again: done, the last day hands
    // over to it, and the cursor stays in its week.
    it('hands the last day of a week over to a day left incomplete', async () => {
        findActive.mockResolvedValueOnce(lastDay()).mockResolvedValueOnce(null);
        findSession.mockResolvedValueOnce({
            id: 's3',
            workoutId: 'w2',
            completedAt: null,
            logs: [
                {
                    exerciseId: 'e1',
                    slot: '1',
                    weight: 60,
                    reps: 8,
                    effort: 'normal',
                },
            ],
        });
        // w2 is the one on screen, its one set just in.
        findSessions.mockResolvedValue([
            w1([]),
            {
                workoutId: 'w2',
                completedAt: null,
                logs: [
                    {
                        exerciseId: 'e1',
                        slot: '1',
                        weight: 60,
                        reps: 8,
                        effort: 'normal',
                    },
                ],
            },
        ]);

        await todayWorkout('ada');
        expect(moveRoutine).toHaveBeenCalledWith({
            where: { id: 'r1', cursor: 3 },
            data: { pickedWorkoutId: 'w1' },
        });
        expect(transaction).toHaveBeenCalledWith(['close', 'move']);
    });

    // Left with blanks itself, and the first such day: there is nowhere else
    // to go, so it stays, read until it is taken up again.
    it('keeps the last day of a week on screen when it is the one left', async () => {
        const closed = { workoutId: 'w2', completedAt: new Date(), logs: [] };
        findActive.mockResolvedValueOnce(lastDay());
        findSession.mockResolvedValueOnce({ id: 's3', ...closed });
        findSessions.mockResolvedValue([
            w1([
                {
                    exerciseId: 'e1',
                    slot: '1',
                    weight: 60,
                    reps: 8,
                    effort: 'normal',
                },
            ]),
            closed,
        ]);

        const today = await todayWorkout('ada');
        expect(transaction).not.toHaveBeenCalled();
        expect(today).toMatchObject({
            workout: { id: 'w2' },
            started: false,
            days: [
                { id: 'w1', status: 'done' },
                { id: 'w2', status: 'incomplete' },
            ],
        });
    });

    it('moves on from the last day once the week is done in full', async () => {
        findActive.mockResolvedValueOnce(lastDay()).mockResolvedValueOnce(null);
        findSession.mockResolvedValueOnce({
            id: 's3',
            workoutId: 'w2',
            completedAt: null,
            logs: [
                {
                    exerciseId: 'e1',
                    slot: '1',
                    weight: 60,
                    reps: 8,
                    effort: 'normal',
                },
            ],
        });
        findSessions.mockResolvedValue([
            w1([
                {
                    exerciseId: 'e1',
                    slot: '1',
                    weight: 60,
                    reps: 8,
                    effort: 'normal',
                },
            ]),
        ]);

        await todayWorkout('ada');
        expect(moveRoutine).toHaveBeenCalledWith({
            where: { id: 'r1', cursor: 3 },
            data: { cursor: { increment: 1 }, pickedWorkoutId: null },
        });
    });

    // Two days a week, the cursor on week 2's first and its second picked.
    const picked = () => {
        const routine = active('routine');
        return {
            ...routine,
            pickedWorkoutId: 'w2',
            workouts: [
                routine.workouts[0],
                { ...routine.workouts[0], id: 'w2', name: 'Push' },
            ],
        };
    };

    it('puts the picked day on screen, with the days of the week', async () => {
        findActive.mockResolvedValueOnce(picked());
        findSession.mockResolvedValueOnce(null);

        const today = await todayWorkout('ada');
        expect(findSession.mock.calls[0][0].where).toEqual({
            userId_workoutId_week: { userId: 'ada', workoutId: 'w2', week: 2 },
        });
        expect(today).toMatchObject({
            day: 1,
            workout: { id: 'w2' },
            days: [
                { id: 'w1', name: 'Legs', index: 0, status: 'pending' },
                { id: 'w2', name: 'Push', index: 1, status: 'pending' },
            ],
        });
    });

    // Emptied by an edit of the plan: nothing to train, so not one to pick,
    // nor one left to take up again.
    it('leaves a day with no sets out of the days', async () => {
        const routine = picked();
        routine.workouts[0] = { ...routine.workouts[0], exercises: [] };
        findActive.mockResolvedValueOnce(routine);
        findSession.mockResolvedValueOnce(null);

        const today = await todayWorkout('ada');
        expect(today).toMatchObject({ days: [{ id: 'w2', index: 1 }] });
        expect(today && 'days' in today && today.days).toHaveLength(1);
    });

    // The cursor steps over it once it gets there, already complete.
    it('drops the pick once done and leaves the cursor where it was', async () => {
        findActive.mockResolvedValueOnce(picked()).mockResolvedValueOnce(null);

        await todayWorkout('ada');
        expect(moveRoutine).toHaveBeenCalledTimes(1);
        expect(moveRoutine).toHaveBeenCalledWith({
            where: { id: 'r1', pickedWorkoutId: 'w2' },
            data: { pickedWorkoutId: null },
        });
        expect(findActive).toHaveBeenCalledTimes(2);
    });

    // Closed with its blanks and picked to be taken up again: read until
    // started, and marked in what the day can be changed to.
    it('shows a picked day left incomplete, not under way', async () => {
        const closed = { workoutId: 'w2', completedAt: new Date(), logs: [] };
        findActive.mockResolvedValueOnce(picked());
        findSession.mockResolvedValueOnce({ id: 's2', ...closed });
        findSessions.mockResolvedValue([closed]);

        const today = await todayWorkout('ada');
        expect(moveRoutine).not.toHaveBeenCalled();
        expect(today).toMatchObject({
            workout: { id: 'w2' },
            started: false,
            days: [
                { id: 'w1', status: 'pending' },
                { id: 'w2', status: 'incomplete' },
            ],
        });
    });

    // What it had when it was left is handed over, not to be edited; what
    // went in since is not.
    it('hands over what a day taken up again had when it was left', async () => {
        const routine = picked();
        const set = { kind: 'normal', repMode: 'range' };
        routine.workouts[1] = {
            ...routine.workouts[1],
            exercises: [{ id: 'e1', sets: [set, set, set] }],
        };
        const log = (slot: string, at: string) => ({
            exerciseId: 'e1',
            slot,
            weight: 60,
            reps: 8,
            effort: 'normal',
            createdAt: new Date(at),
        });
        findActive.mockResolvedValueOnce(routine);
        findSession.mockResolvedValueOnce({
            id: 's2',
            completedAt: null,
            leftAt: new Date('2026-10-01T10:00:00Z'),
            logs: [
                log('1', '2026-10-01T09:30:00Z'),
                log('2', '2026-10-02T18:00:00Z'),
            ],
        });

        const today = await todayWorkout('ada');
        expect(today).toMatchObject({ started: true });
        expect(today && 'locked' in today && today.locked).toEqual({
            e1: { 0: { weight: 60, reps: 8, effort: 'normal' } },
        });
    });
});

describe('the inboxes', () => {
    // Each section answers its own: routines in one, workouts in the other.
    it('keeps the routines and the workouts apart', async () => {
        findRequests.mockReset().mockResolvedValue([]);
        countRequestRows.mockReset().mockResolvedValue(0);

        await requestsOf('ada', page);
        await countRequests('ada');
        await requestsOf('ada', page, 'workout');
        await countRequests('ada', 'workout');

        const routines = { recipientId: 'ada', routine: { kind: 'routine' } };
        const workouts = { recipientId: 'ada', routine: { kind: 'workout' } };
        expect(findRequests.mock.calls.map(([q]) => q.where)).toEqual([
            routines,
            workouts,
        ]);
        expect(countRequestRows.mock.calls.map(([q]) => q.where)).toEqual([
            routines,
            workouts,
        ]);
    });
});
