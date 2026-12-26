import {
    acceptRequest,
    findRecipient,
    findRoutineMember,
    inviteRoutineMembers,
    toggleFollow,
} from '@/app/actions';
import { Prisma } from '@/generated/prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const upsertFollow = vi.fn();
const upsertMember = vi.fn();
const upsertRequest = vi.fn();
const findRequest = vi.fn();
const deleteRequest = vi.fn();
const transaction = vi.fn();
const queryUsers = vi.fn();
const findMembers = vi.fn();
const findInvites = vi.fn();
const findUsers = vi.fn();
const requireRoutine = vi.fn();

vi.mock('@/lib/auth', () => ({
    requireUser: async () => ({ id: 'ada', username: 'ada_l' }),
}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/access', () => ({
    requireRoutine: (...args: unknown[]) => requireRoutine(...args),
}));
vi.mock('@/lib/db', () => ({
    prisma: {
        $queryRaw: (...args: unknown[]) => queryUsers(...args),
        user: { findMany: (...args: unknown[]) => findUsers(...args) },
        follow: { upsert: (...args: unknown[]) => upsertFollow(...args) },
        routineMember: {
            upsert: (...args: unknown[]) => upsertMember(...args),
            findMany: (...args: unknown[]) => findMembers(...args),
        },
        routineRequest: {
            upsert: (...args: unknown[]) => upsertRequest(...args),
            findFirst: (...args: unknown[]) => findRequest(...args),
            findMany: (...args: unknown[]) => findInvites(...args),
            delete: (...args: unknown[]) => deleteRequest(...args),
        },
        $transaction: (...args: unknown[]) => transaction(...args),
    },
}));
// The real translator, so the messages under test are the shipped ones.
vi.mock('@/i18n/server', async () => {
    const { createT, dictionaries } = await import('@/i18n/config');
    return { getT: async () => createT(dictionaries.en) };
});

beforeEach(() => {
    for (const mock of [
        upsertFollow,
        upsertMember,
        upsertRequest,
        findRequest,
        deleteRequest,
        transaction,
        queryUsers,
        findMembers,
        findInvites,
        findUsers,
        requireRoutine,
    ])
        mock.mockReset();
    // Everyone asked for is still there, and nobody is in yet, unless a test
    // says otherwise.
    findUsers.mockImplementation(async ({ where }) =>
        where.id.in.map((id: string) => ({ id }))
    );
    findMembers.mockResolvedValue([]);
});

// `requireRoutine` says no by throwing, before anything is read or written.
describe('the people of a routine are its owner’s to change', () => {
    it.each([
        ['looking someone up', () => findRoutineMember('r1', 'bob')],
        ['inviting', () => inviteRoutineMembers('r1', ['bob'])],
    ])('refuses anyone else %s', async (_, act) => {
        requireRoutine.mockRejectedValue(new Error('No access'));
        await expect(act()).rejects.toThrow('No access');

        // Theirs, and a routine: a workout has no people.
        expect(requireRoutine).toHaveBeenCalledWith('r1', 'ada', 'routine');
        for (const reached of [
            queryUsers,
            findUsers,
            findMembers,
            upsertRequest,
            transaction,
        ])
            expect(reached).not.toHaveBeenCalled();
    });
});

// Exactly these calls: with an empty `update` Prisma no longer writes the row
// atomically, and of two clicks at once one fails (see `openSession`).
describe('writes that a double click repeats', () => {
    it('follows someone', async () => {
        await toggleFollow('bob', true);
        const pair = { followerId: 'ada', followingId: 'bob' };
        expect(upsertFollow).toHaveBeenCalledWith({
            where: { followerId_followingId: pair },
            create: pair,
            update: pair,
        });
    });

    it('invites a member', async () => {
        await inviteRoutineMembers('r1', ['bob']);
        const request = {
            kind: 'member',
            routineId: 'r1',
            recipientId: 'bob',
        };
        expect(upsertRequest).toHaveBeenCalledWith({
            where: { kind_routineId_recipientId: request },
            create: request,
            update: { kind: 'member' },
        });
    });
});

describe('inviteRoutineMembers', () => {
    beforeEach(() => {
        upsertRequest.mockImplementation(({ create }) => create.recipientId);
    });

    it('asks everyone at once, each only once', async () => {
        await expect(
            inviteRoutineMembers('r1', ['bob', 'cleo', 'bob'])
        ).resolves.toBeUndefined();
        expect(transaction).toHaveBeenCalledExactlyOnceWith(['bob', 'cleo']);
    });

    // They accepted while they waited on the list.
    it('asks nobody, and says who, when someone is already in', async () => {
        findMembers.mockResolvedValue([{ user: { id: 'bob' } }]);
        await expect(
            inviteRoutineMembers('r1', ['bob', 'cleo'])
        ).resolves.toEqual({
            error: 'Someone you chose is already a member and is off the list',
            gone: ['bob'],
        });
        expect(transaction).not.toHaveBeenCalled();
    });

    it.each([
        ['nobody', []],
        ['more than fit', Array.from({ length: 6 }, (_, i) => `u${i}`)],
        ['something that is no list', 'bob' as unknown as string[]],
    ])('refuses %s', async (_, ids) => {
        await expect(inviteRoutineMembers('r1', ids)).resolves.toEqual({
            error: 'Choose between 1 and 5 people',
        });
        expect(transaction).not.toHaveBeenCalled();
    });

    it('asks nobody when the owner is among them', async () => {
        await expect(
            inviteRoutineMembers('r1', ['bob', 'ada'])
        ).resolves.toEqual({ error: 'This routine is already yours' });
        expect(transaction).not.toHaveBeenCalled();
    });

    it('asks nobody, and says who, when an account is gone', async () => {
        findUsers.mockResolvedValue([{ id: 'bob' }]);
        await expect(
            inviteRoutineMembers('r1', ['bob', 'cleo'])
        ).resolves.toEqual({ error: expect.any(String), gone: ['cleo'] });
        expect(transaction).not.toHaveBeenCalled();
    });
});

describe('acceptRequest', () => {
    beforeEach(() =>
        findRequest.mockResolvedValue({ kind: 'member', routineId: 'r1' })
    );

    it('joins the routine and drops the request together', async () => {
        upsertMember.mockReturnValue('join');
        deleteRequest.mockReturnValue('drop');
        await expect(acceptRequest('q1')).resolves.toBeUndefined();
        const member = { routineId: 'r1', userId: 'ada' };
        expect(upsertMember).toHaveBeenCalledWith({
            where: { routineId_userId: member },
            create: member,
            update: member,
        });
        expect(deleteRequest).toHaveBeenCalledWith({ where: { id: 'q1' } });
        expect(transaction).toHaveBeenCalledWith(['join', 'drop']);
    });

    // Answered from another screen, or taken back, once it had been read.
    it('says so when the request is gone by the time it is answered', async () => {
        transaction.mockRejectedValue(
            new Prisma.PrismaClientKnownRequestError('gone', {
                code: 'P2025',
                clientVersion: 'test',
            })
        );
        await expect(acceptRequest('q1')).resolves.toEqual({
            error: 'That request no longer exists',
        });
    });

    it('does not hide any other failure', async () => {
        transaction.mockRejectedValue(new Error('down'));
        await expect(acceptRequest('q1')).rejects.toThrow('down');
    });
});

describe('looking people up', () => {
    const person = (id: string) => ({
        id,
        name: id,
        username: id,
        image: null,
    });
    const looks = [
        ['to add them', (typed: string) => findRoutineMember('r1', typed)],
        [
            'to send them a routine',
            (typed: string) => findRecipient('r1', typed),
        ],
    ] as const;

    beforeEach(() => {
        queryUsers.mockResolvedValue([]);
        findMembers.mockResolvedValue([]);
        findInvites.mockResolvedValue([]);
    });

    it.each(looks)(
        'asks for what was typed, never for oneself, ten at most, %s',
        async (_, look) => {
            expect(await look(' @Bo_ ')).toEqual({
                error: 'Nobody matches that',
            });
            const values = queryUsers.mock.lastCall!.slice(1);
            expect(new Set(values)).toEqual(new Set(['ada', 'bo_', 10]));
        }
    );

    // An empty string is in every username: it would list the whole app.
    describe.each(looks)('%s', (_, look) => {
        it.each(['', ' @ '])('asks nothing for "%s"', async (typed) => {
            expect(await look(typed)).toEqual({
                error: 'Type a name or username',
            });
            expect(queryUsers).not.toHaveBeenCalled();
        });

        // The username is asked for as typed, the name without its accents.
        it('drops the accents for the name', async () => {
            await look('María');
            const values = queryUsers.mock.lastCall!.slice(1);
            expect(values).toContain('maría');
            expect(values).toContain('maria');
        });

        // An accent on its own is nothing once accents are dropped.
        it('asks nothing for a lone accent', async () => {
            await look('\u0301');
            expect(queryUsers).not.toHaveBeenCalled();
        });

        it('takes a single letter', async () => {
            await look('b');
            expect(queryUsers).toHaveBeenCalled();
        });
    });

    it('says so when it is their own username', async () => {
        expect(await findRoutineMember('r1', '@Ada_L')).toEqual({
            error: 'This routine is already yours',
        });
        expect(await findRecipient('r1', 'ada_l')).toEqual({
            error: "You can't send the routine to yourself",
        });
    });

    it('answers with everyone found, in order', async () => {
        const found = [person('bob'), person('bobby')];
        queryUsers.mockResolvedValue(found);
        expect(await findRecipient('r1', 'bob')).toEqual({ found });
    });

    it('marks who is already in or already asked', async () => {
        queryUsers.mockResolvedValue(['bo', 'bob', 'boris'].map(person));
        findMembers.mockResolvedValue([{ user: person('bob') }]);
        findInvites.mockResolvedValue([{ recipient: person('boris') }]);

        const { found } = await findRoutineMember('r1', 'bob');
        expect(found!.map(({ id, standing }) => [id, standing])).toEqual([
            ['bo', undefined],
            ['bob', 'member'],
            ['boris', 'invited'],
        ]);
    });
});
