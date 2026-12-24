import {
    acceptRequest,
    inviteRoutineMember,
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

vi.mock('@/lib/auth', () => ({ requireUser: async () => ({ id: 'ada' }) }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/access', () => ({ requireRoutine: vi.fn() }));
vi.mock('@/lib/db', () => ({
    prisma: {
        follow: { upsert: (...args: unknown[]) => upsertFollow(...args) },
        routineMember: {
            upsert: (...args: unknown[]) => upsertMember(...args),
        },
        routineRequest: {
            upsert: (...args: unknown[]) => upsertRequest(...args),
            findFirst: (...args: unknown[]) => findRequest(...args),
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
    ])
        mock.mockReset();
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
        await inviteRoutineMember('r1', 'bob');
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
