import { GET } from '@/app/routines/[id]/export/route';
import type { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routineDetail = vi.fn();
const isMember = vi.fn();

vi.mock('@/lib/auth', () => ({ currentUser: async () => ({ id: 'ada' }) }));
vi.mock('@/i18n/server', async () => {
    const { createT, dictionaries } = await import('@/i18n/config');
    return { getT: async () => createT(dictionaries.en) };
});
vi.mock('@/lib/queries', () => ({
    routineDetail: () => routineDetail(),
    isMember: async () => isMember(),
}));
vi.mock('@/lib/export', () => ({
    routineWorkbook: async () => new Uint8Array(),
    fileName: () => 'PPL',
    xlsxResponse: () => new Response(null, { status: 200 }),
}));

const set = { repMode: 'range', repMin: 8, repMax: 10, technique: null };
const complete = [{ exercises: [{ name: 'Squat', sets: [set] }] }];
const incomplete = [{ exercises: [] }];

const status = async (routine: object) => {
    routineDetail.mockResolvedValue({
        id: 'r1',
        kind: 'routine',
        creatorId: 'bob',
        isPublic: true,
        workouts: complete,
        ...routine,
    });
    const answer = await GET(
        {} as NextRequest,
        { params: Promise.resolve({ id: 'r1' }) } as Parameters<typeof GET>[1]
    );
    return answer.status;
};

beforeEach(() => isMember.mockReset().mockReturnValue(false));

// The same people the routine page lets in: a stranger is not even told that
// an incomplete one is there.
describe('GET /routines/[id]/export', () => {
    it('hands a complete public routine to anyone', async () => {
        expect(await status({})).toBe(200);
    });

    it.each([
        ['a private routine', { isPublic: false }],
        ['an incomplete public one', { workouts: incomplete }],
    ])('hides %s from a stranger', async (_, extra) => {
        expect(await status(extra)).toBe(404);
    });

    it.each([
        ['its owner', { creatorId: 'ada' }, false],
        ['a member', {}, true],
    ])('tells %s it is incomplete', async (_, extra, member) => {
        isMember.mockReturnValue(member);
        expect(await status({ workouts: incomplete, ...extra })).toBe(409);
    });
});
