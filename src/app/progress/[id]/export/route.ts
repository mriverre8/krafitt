import { getT } from '@/i18n/server';
import { currentUser } from '@/lib/auth';
import { fileName, routineWorkbook, xlsxResponse } from '@/lib/export';
import { toKind } from '@/lib/progress';
import { isMember, routineHistory } from '@/lib/queries';
import type { NextRequest } from 'next/server';

/** The routine as an .xlsx with what has been trained in it so far: for
    whoever may read its history, the same people the history page lets in. */
export async function GET(
    _req: NextRequest,
    ctx: RouteContext<'/progress/[id]/export'>
) {
    const { id } = await ctx.params;
    const user = await currentUser();
    if (!user) return new Response(null, { status: 401 });

    const [history, t] = await Promise.all([routineHistory(id), getT()]);
    if (!history) return new Response(null, { status: 404 });
    const { routine, byDay, startedOn } = history;
    // Workouts do not export.
    if (toKind(routine.kind) === 'workout')
        return new Response(null, { status: 404 });
    if (routine.creatorId !== user.id && !(await isMember(id, user.id)))
        return new Response(null, { status: 404 });

    const workouts = routine.workouts.map((workout) => ({
        ...workout,
        // Every week with a session; a filled-in one has logs but no date.
        weeks: Object.fromEntries(
            Object.entries(byDay[workout.id] ?? {}).map(([week, logs]) => [
                week,
                { startedAt: startedOn[workout.id]?.[+week], logs },
            ])
        ),
    }));

    return xlsxResponse(
        await routineWorkbook({ ...routine, workouts }, t),
        `${fileName(routine, user.id)} - ${t('progress.title')}`
    );
}
