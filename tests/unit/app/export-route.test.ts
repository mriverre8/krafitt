import { GET } from '@/app/progress/[id]/export/route';
import type { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const routineHistory = vi.fn();
const routineWorkbook = vi.fn();

vi.mock('@/lib/auth', () => ({ currentUser: async () => ({ id: 'ada' }) }));
vi.mock('@/i18n/server', async () => {
    const { createT, dictionaries } = await import('@/i18n/config');
    return { getT: async () => createT(dictionaries.en) };
});
vi.mock('@/lib/queries', () => ({
    routineHistory: (...args: unknown[]) => routineHistory(...args),
    isMember: async () => false,
}));
vi.mock('@/lib/export', () => ({
    routineWorkbook: (...args: unknown[]) => routineWorkbook(...args),
    fileName: () => 'PPL',
    xlsxResponse: () => new Response(null, { status: 200 }),
}));

const get = () =>
    GET(
        {} as NextRequest,
        {
            params: Promise.resolve({ id: 'r1' }),
        } as Parameters<typeof GET>[1]
    );

beforeEach(() => {
    routineWorkbook.mockReset().mockResolvedValue(new Uint8Array());
});

describe('GET /progress/[id]/export', () => {
    // Every week with a session goes in, dated or not: one filled in from the
    // history has its sets but no day it was started on.
    it('exports every week logged, the undated ones without a date', async () => {
        const started = new Date('2026-10-12T10:00Z');
        const week1 = { e1: { 0: { weight: 60, reps: 8 } } };
        const week2 = { e1: { 0: { weight: 62.5, reps: 8 } } };
        routineHistory.mockResolvedValue({
            routine: {
                id: 'r1',
                kind: 'routine',
                creatorId: 'ada',
                workouts: [{ id: 'w1', name: 'A', exercises: [] }],
            },
            byDay: { w1: { 1: week1, 2: week2 } },
            startedOn: { w1: { 1: started } },
        });

        expect((await get()).status).toBe(200);
        expect(routineWorkbook.mock.calls[0][0].workouts[0].weeks).toEqual({
            1: { startedAt: started, logs: week1 },
            2: { startedAt: undefined, logs: week2 },
        });
    });
});
