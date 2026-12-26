'use server';

import { Prisma } from '@/generated/prisma/client';
import type { Translate } from '@/i18n/config';
import { getT } from '@/i18n/server';
import {
    requireEditableRoutine,
    requireOwner,
    requireRoutine,
    requireUnstartedRoutine,
    routineIdOfWorkout,
} from '@/lib/access';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/db';
import {
    DROP_PERCENT,
    EXERCISES,
    NAME_MAX,
    REPS,
    REST_SECONDS,
    maxDigits,
    SETS,
    WEEKS,
    WEIGHT,
    RECIPIENTS_MAX,
} from '@/lib/constants';
import { isRepMode, isTimed } from '@/lib/reps';
import {
    isSetKind,
    readSetValue,
    setName,
    setPlaces,
    type Kinded,
} from '@/lib/sets';
import type { DayState, FormState, FoundMember, FoundUser } from '@/lib/forms';
import { matchExercises, setSlots, toLogs } from '@/lib/history';
import {
    currentWeek,
    isDayFixable,
    isRoutineFinished,
    isSessionComplete,
    isSetEnabled,
    positionFromCursor,
    sectionOf,
    shownDay,
    toEffort,
    isWeekClosed,
    toKind,
    type Effort,
} from '@/lib/progress';
import {
    isMember,
    planExercises,
    routineDetail,
    routineInvites,
    routineMembers,
    usersMatching,
    isLockedLog,
    weekDays,
} from '@/lib/queries';
import { calendarDay, normalUsername } from '@/lib/utils';
import { isRoutineComplete, workoutProblems } from '@/lib/validate';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

const str = (data: FormData, key: string) => String(data.get(key) ?? '').trim();
const int = (data: FormData, key: string) =>
    Number.parseInt(String(data.get(key) ?? ''), 10);

const inWeekRange = (weeks: number, min: number) =>
    Number.isInteger(weeks) && weeks >= min && weeks <= WEEKS.max;

// ---------- routines ----------

export async function createRoutine(
    _previous: FormState,
    data: FormData
): Promise<FormState> {
    const user = await requireUser();
    const t = await getT();
    const name = str(data, 'name');
    // Open-ended is stated by the form, not inferred from a missing number:
    // the weeks field is disabled while it is off, so it sends nothing either way.
    const durationWeeks =
        str(data, 'indefinite') === 'on' ? null : int(data, 'durationWeeks');

    if (!name) return { error: t('error.routineName') };
    if (name.length > NAME_MAX) return { error: t('error.nameTooLong') };
    if (durationWeeks !== null && !inWeekRange(durationWeeks, WEEKS.min)) {
        return { error: t('error.duration') };
    }

    const routine = await prisma.routine.create({
        data: { name, durationWeeks, creatorId: user.id },
    });

    revalidatePath('/routines');
    redirect(`/routines/${routine.id}`);
}

/**
 * A workout is made with the one day it will ever have, under its own name,
 * and with no duration: it is done as many times as one likes.
 */
export async function createWorkout(
    _previous: FormState,
    data: FormData
): Promise<FormState> {
    const user = await requireUser();
    const t = await getT();
    const name = str(data, 'name');

    if (!name) return { error: t('error.workoutTitle') };
    if (name.length > NAME_MAX) return { error: t('error.nameTooLong') };

    const workout = await prisma.routine.create({
        data: {
            name,
            kind: 'workout',
            durationWeeks: null,
            creatorId: user.id,
            workouts: { create: { name, order: 0 } },
        },
    });

    revalidatePath('/workouts');
    redirect(`/workouts/${workout.id}`);
}

/** Starting a workout is putting it on the home screen, where it is trained:
    the same move as setting a routine active, and the same bar to clear. */
export async function startWorkout(routineId: string) {
    const result = await setActiveRoutine(routineId);
    if (result?.error) return result;
    redirect('/');
}

export async function setActiveRoutine(routineId: string) {
    const user = await requireUser();
    await requireRoutine(routineId, user.id);

    const t = await getT();
    const routine = await routineDetail(routineId);

    if (!routine || !isRoutineComplete(routine, t)) {
        return { error: t('error.routineIncomplete') };
    }

    // A workout under way is finished or left, never pushed aside: nothing
    // takes its place on the home screen until it is done.
    const underWay = await prisma.routine.findFirst({
        where: {
            creatorId: user.id,
            kind: 'workout',
            isActive: true,
            id: { not: routineId },
        },
        select: { name: true },
    });
    if (underWay) {
        return { error: t('error.workoutInProgress', { name: underWay.name }) };
    }

    if (
        isRoutineFinished(
            routine.cursor,
            routine.workouts.length,
            routine.durationWeeks
        )
    ) {
        return { error: t('error.routineFinished') };
    }

    await prisma.$transaction([
        prisma.routine.updateMany({
            where: { creatorId: user.id },
            data: { isActive: false },
        }),
        prisma.routine.update({
            where: { id: routineId },
            data: { isActive: true },
        }),
    ]);
    revalidatePath('/');
    revalidatePath('/routines');
    revalidatePath('/workouts');
}

export async function deactivateRoutine(routineId: string) {
    const user = await requireUser();
    await requireRoutine(routineId, user.id, 'routine');

    await prisma.routine.update({
        where: { id: routineId },
        data: { isActive: false },
    });
    revalidatePath('/');
    revalidatePath('/routines');
}

/**
 * Sharing is a read grant and nothing more: public opens the plan to anyone
 * with an account, and lists it on its owner's profile. Editing, activating and
 * the logs stay with the owner.
 * Only a complete plan can be public: `hideIncomplete` takes it back, and what
 * a stranger reads or copies is checked again, for one that slipped through.
 */
export async function setRoutineVisibility(
    routineId: string,
    isPublic: boolean
): Promise<FormState> {
    const user = await requireUser();
    const t = await getT();
    const routine = await requireOwner(await routineDetail(routineId), user.id);
    if (isPublic && !isRoutineComplete(routine, t))
        return { error: t('error.publishIncomplete') };

    await prisma.routine.update({
        where: { id: routineId },
        data: { isPublic },
    });
    revalidatePath(`${sectionOf(routine.kind)}/${routineId}`);
    return { ok: true };
}

/**
 * Takes a public plan back to private once an edit has left it incomplete, and
 * hands back what to tell its owner. Called after every write that can leave a
 * hole in the plan. Completing it again does not publish it: that is asked for.
 */
async function hideIncomplete(
    { isPublic }: { isPublic: boolean },
    routineId: string,
    t: Translate
): Promise<string | undefined> {
    if (!isPublic) return;
    const routine = await routineDetail(routineId);
    if (!routine || isRoutineComplete(routine, t)) return;

    await prisma.routine.update({
        where: { id: routineId },
        data: { isPublic: false },
    });
    return t(
        toKind(routine.kind) === 'workout'
            ? 'toast.workoutHidden'
            : 'toast.routineHidden'
    );
}

export async function renameRoutine(
    routineId: string,
    _previous: FormState,
    data: FormData
): Promise<FormState> {
    const user = await requireUser();
    const t = await getT();
    const name = str(data, 'name');

    if (!name) return { error: t('error.routineName') };
    if (name.length > NAME_MAX) return { error: t('error.nameTooLong') };
    const routine = await requireRoutine(routineId, user.id);
    const section = sectionOf(routine.kind);

    // A workout's one day goes by the workout's name, so the home screen and
    // the history, which title the day, say the same thing.
    await prisma.routine.update({
        where: { id: routineId },
        data: {
            name,
            workouts:
                toKind(routine.kind) === 'workout'
                    ? { updateMany: { where: {}, data: { name } } }
                    : undefined,
        },
    });
    revalidatePath(`${section}/${routineId}`);
    revalidatePath(section);
    revalidatePath('/');
    return { ok: true };
}

/**
 * The one part of a plan that stays editable once training has started: a block
 * can be cut short or run on.
 *
 * The floor is the week being trained, which ends the routine the moment it is
 * finished — behind that lie weeks already logged, and those are history. The
 * ceiling is the same 52 the form offers. An open-ended routine has no duration
 * to move; it is the one shape this refuses.
 */
export async function setRoutineDuration(
    routineId: string,
    _previous: FormState,
    data: FormData
): Promise<FormState> {
    const user = await requireUser();
    const t = await getT();
    const durationWeeks = int(data, 'durationWeeks');
    const routine = await requireRoutine(routineId, user.id, 'routine');

    if (routine.durationWeeks === null) {
        return { error: t('error.durationOpenEnded') };
    }

    const workoutCount = await prisma.workout.count({ where: { routineId } });
    const min = currentWeek(routine.cursor, workoutCount);
    if (!inWeekRange(durationWeeks, min)) {
        return { error: t('error.durationRange', { min, max: WEEKS.max }) };
    }

    await prisma.routine.update({
        where: { id: routineId },
        data: { durationWeeks },
    });
    revalidatePath(`/routines/${routineId}`);
    revalidatePath('/routines');
    revalidatePath('/');
    return { ok: true };
}

export async function deleteRoutine(routineId: string) {
    const user = await requireUser();
    const routine = await requireRoutine(routineId, user.id);
    await prisma.routine.delete({ where: { id: routineId } });
    revalidatePath('/');
    redirect(sectionOf(routine.kind));
}

/**
 * A fresh start on the same plan: days, exercises and sets are copied, and
 * nothing that was lived through them is. Being started or finished is read off
 * the cursor and the sessions, so leaving those behind is what makes the copy
 * pending — and private, like any routine that was just made.
 *
 * `memberId` lets someone in on the copy in the same write: the sender of a
 * routine watching how the recipient gets on with it.
 *
 * Not `async` on purpose: the bare Prisma query is lazy, so `acceptRequest`
 * can run it inside a `$transaction` batch.
 */
function copyRoutine(
    routine: NonNullable<Awaited<ReturnType<typeof routineDetail>>>,
    creatorId: string,
    name: string,
    memberId?: string
) {
    return prisma.routine.create({
        data: {
            name,
            // A workout copies as a workout: one day, done as often as one likes.
            kind: routine.kind,
            durationWeeks: routine.durationWeeks,
            creatorId,
            members: memberId ? { create: { userId: memberId } } : undefined,
            workouts: {
                create: routine.workouts.map((workout) => ({
                    // A workout's one day goes by the workout's own name.
                    name:
                        toKind(routine.kind) === 'workout'
                            ? name
                            : workout.name,
                    order: workout.order,
                    exercises: {
                        create: workout.exercises.map((exercise) => ({
                            name: exercise.name,
                            order: exercise.order,
                            preview: exercise.preview,
                            sets: {
                                create: exercise.sets.map((set) => ({
                                    order: set.order,
                                    repMode: set.repMode,
                                    repMin: set.repMin,
                                    repMax: set.repMax,
                                    technique: set.technique,
                                    kind: set.kind,
                                    value: set.value,
                                })),
                            },
                        })),
                    },
                })),
            },
        },
    });
}

export async function duplicateRoutine(routineId: string) {
    const user = await requireUser();
    await requireRoutine(routineId, user.id);

    const [routine, t] = await Promise.all([routineDetail(routineId), getT()]);
    if (!routine) return { error: t('error.routineNotFound') };

    const room = NAME_MAX - t('routine.copyName', { name: '' }).length;
    const copy = await copyRoutine(
        routine,
        user.id,
        t('routine.copyName', { name: routine.name.slice(0, room) })
    );
    // A workout's copy is a workout, and opens among the workouts.
    const section = sectionOf(routine.kind);
    revalidatePath(section);
    redirect(`${section}/${copy.id}`);
}

/**
 * Someone else's plan, made one's own: whoever may read it may keep it —
 * through public, if it is complete, or through being let in. The name stays —
 * in the saver's list there is no original for it to be a copy of.
 */
export async function saveRoutine(routineId: string) {
    const user = await requireUser();
    const [routine, t] = await Promise.all([routineDetail(routineId), getT()]);
    if (!routine) return { error: t('error.routineNotFound') };

    const allowed =
        routine.creatorId !== user.id &&
        ((routine.isPublic && isRoutineComplete(routine, t)) ||
            (await isMember(routineId, user.id)));
    if (!allowed) return { error: t('error.noAccess') };

    const copy = await copyRoutine(routine, user.id, routine.name);
    const section = sectionOf(routine.kind);
    revalidatePath(section);
    redirect(`${section}/${copy.id}`);
}

/**
 * The people a typed name or username, or a piece of one, could mean; or why
 * there is no answer.
 */
async function lookUpUsers(
    typed: string,
    user: { id: string; username?: string | null },
    selfError: 'error.memberSelf' | 'error.sendSelf'
): Promise<{ found: FoundUser[]; error?: undefined } | { error: string }> {
    const t = await getT();
    const username = normalUsername(typed);
    if (!username) return { error: t('error.memberUsername') };

    const found = await usersMatching(username, user.id);
    if (found.length > 0) return { found };
    return {
        error: t(
            username === user.username ? selfError : 'error.memberNotFound'
        ),
    };
}

/**
 * Who to send a routine to, looked up the same way the member search does, and
 * owner-only the same. Being a member already is no bar — they get a copy of
 * their own.
 */
export async function findRecipient(
    routineId: string,
    username: string
): Promise<{ found?: FoundUser[]; error?: string }> {
    const user = await requireUser();
    await requireRoutine(routineId, user.id);
    return lookUpUsers(username, user, 'error.sendSelf');
}

/**
 * The ids a picker sent, each once, or why nobody is asked: to all of them or
 * to none.
 *
 * `gone` are the ones whose account was deleted since they were picked: the
 * form still knows who they were, and takes them off its list.
 */
async function checkRecipients(
    userIds: string[],
    userId: string,
    selfError: 'error.memberSelf' | 'error.sendSelf'
): Promise<
    { ids: string[]; error?: undefined } | { error: string; gone?: string[] }
> {
    const t = await getT();
    const ids = Array.isArray(userIds) ? [...new Set(userIds)] : [];
    if (ids.length === 0 || ids.length > RECIPIENTS_MAX)
        return { error: t('error.recipients', { max: RECIPIENTS_MAX }) };
    if (ids.includes(userId)) return { error: t(selfError) };

    const there = await prisma.user.findMany({
        where: { id: { in: ids } },
        select: { id: true },
    });
    const gone = ids.filter((id) => !there.some((person) => person.id === id));
    if (gone.length > 0) return { error: t('error.recipientsGone'), gone };
    return { ids };
}

/**
 * The owner's plan — routine or workout — offered to other people as one of
 * their own, to all of them or to none: the same fresh copy `saveRoutine`
 * makes, only pushed rather than pulled. Nothing is copied yet: it waits as a
 * request until each accepts it, and sending again before they answer only
 * updates the member choice. Nothing on the sender's side changes, so there is
 * nothing of theirs to revalidate.
 */
export async function sendRoutine(
    routineId: string,
    userIds: string[],
    addMe: boolean
): Promise<{ error: string; gone?: string[] } | void> {
    const user = await requireUser();
    await requireRoutine(routineId, user.id);
    const [routine, t] = await Promise.all([routineDetail(routineId), getT()]);

    if (!routine) return { error: t('error.routineNotFound') };
    // The menu hides the option on an incomplete routine; this is what holds.
    if (!isRoutineComplete(routine, t)) {
        return { error: t('error.routineIncomplete') };
    }
    const checked = await checkRecipients(userIds, user.id, 'error.sendSelf');
    if (checked.error !== undefined) return checked;

    // A workout has no people: its copy is each recipient's alone, whatever the
    // form sent.
    const addSender = toKind(routine.kind) === 'routine' && addMe;
    await prisma.$transaction(
        checked.ids.map((recipientId) =>
            prisma.routineRequest.upsert({
                where: requestKey('send', routineId, recipientId),
                create: { kind: 'send', routineId, recipientId, addSender },
                update: { addSender },
            })
        )
    );
}

const requestKey = (
    kind: 'member' | 'send',
    routineId: string,
    recipientId: string
) => ({ kind_routineId_recipientId: { kind, routineId, recipientId } });

// ---------- workouts and exercises ----------

export async function addWorkout(
    _previous: FormState,
    data: FormData
): Promise<FormState> {
    const user = await requireUser();
    const routineId = str(data, 'routineId');
    const name = str(data, 'name');
    const t = await getT();
    if (!name) return { error: t('error.workoutName') };
    if (name.length > NAME_MAX) return { error: t('error.nameTooLong') };
    const routine = await requireUnstartedRoutine(routineId, user.id);

    const order = await prisma.workout.count({ where: { routineId } });
    await prisma.workout.create({ data: { routineId, name, order } });
    const notice = await hideIncomplete(routine, routineId, t);
    revalidatePath(`/routines/${routineId}`);
    return { ok: true, notice };
}

export async function addWorkoutTo(
    routineId: string,
    previous: FormState,
    data: FormData
): Promise<FormState> {
    data.set('routineId', routineId);
    return addWorkout(previous, data);
}

/**
 * A blank field, or a number the form should never have been able to produce.
 *
 * Read against what three digits can hold rather than against `REPS`: a 0 is
 * typeable, so it is saved and left to `badRepFields` to call a hole in the day
 * — same as a range that runs backwards, which has always been saved this way.
 * A refusal here would only put it under the form with nothing stored.
 */
function readReps(value: unknown): number | null | undefined {
    if (value === '' || value === null || value === undefined) return null;
    const reps = Number.parseInt(String(value), 10);
    if (!Number.isInteger(reps) || reps < 0 || reps > maxDigits(REPS.digits)) {
        return undefined;
    }
    return reps;
}

/**
 * The editor submits the whole day as JSON, so this is a trust boundary: nothing
 * about the shape is assumed. Blanks are kept as blanks — a routine is written
 * over several sittings, and `routineProblems` is what decides when it is
 * finished. Only nonsense is rejected outright.
 *
 * The one message the editor gets back sits under the whole day, so it says
 * where: the exercise, named the way the day's own problems name it, and the
 * set, by the label its fields carry.
 */
function readPlan(raw: string, t: Translate) {
    let plan: unknown;
    try {
        plan = JSON.parse(raw);
    } catch {
        return { error: t('error.planUnreadable') };
    }
    if (!Array.isArray(plan)) return { error: t('error.planUnreadable') };
    if (plan.length < 1 || plan.length > EXERCISES.max) {
        return { error: t('error.exercises', { max: EXERCISES.max }) };
    }

    const exercises = [];
    for (const [index, entry] of plan.entries()) {
        const { id, name, preview, sets } = (entry ?? {}) as Record<
            string,
            unknown
        >;
        if (
            (id !== null && typeof id !== 'string') ||
            typeof name !== 'string'
        ) {
            return { error: t('error.planUnreadable') };
        }
        const numbered = t('validate.exerciseN', { n: index + 1 });
        if (name.trim().length > NAME_MAX) {
            return {
                error: t('error.planName', { where: numbered, max: NAME_MAX }),
            };
        }
        const where = name.trim() || numbered;
        if (
            !Array.isArray(sets) ||
            sets.length < SETS.min ||
            sets.length > SETS.max
        ) {
            return {
                error: t('error.sets', {
                    where,
                    min: SETS.min,
                    max: SETS.max,
                }),
            };
        }

        const places = setPlaces(sets.map((row) => (row ?? {}) as Kinded));
        const rows = [];
        for (const [order, row] of sets.entries()) {
            const { kind, mode, repMin, repMax, value, technique } = (row ??
                {}) as Record<string, unknown>;
            const at = { where, set: setName(places[order]) };
            if (!isRepMode(mode)) return { error: t('error.planRepMode', at) };
            const setKind = kind === undefined ? 'normal' : kind;
            if (!isSetKind(setKind)) {
                return { error: t('error.planSetKind', at) };
            }
            if (setKind !== 'normal' && order === 0) {
                return { error: t('error.planSubFirst', { where }) };
            }
            const min = readReps(repMin);
            const max = readReps(repMax);
            if (min === undefined || max === undefined) {
                return {
                    error: t(
                        isTimed(mode) ? 'error.planSeconds' : 'error.planReps',
                        { ...at, max: maxDigits(REPS.digits) }
                    ),
                };
            }
            const amount = readSetValue(value, setKind);
            if (amount === undefined) {
                const drop = setKind === 'drop';
                return {
                    error: t(drop ? 'error.planDrop' : 'error.planRest', {
                        ...at,
                        max: maxDigits(
                            (drop ? DROP_PERCENT : REST_SECONDS).digits
                        ),
                    }),
                };
            }
            rows.push({
                order,
                kind: setKind,
                repMode: mode,
                repMin: min,
                // A timed set names one number at most.
                repMax: mode === 'time' ? null : max,
                value: amount,
                technique:
                    setKind !== 'normal' || typeof technique !== 'string'
                        ? null
                        : technique.trim().slice(0, NAME_MAX),
            });
        }
        exercises.push({
            id,
            name: name.trim(),
            preview: preview === true,
            sets: rows,
        });
    }
    return { exercises };
}

/**
 * Saves a whole day, while it is being trained too. What was logged is never
 * rewritten: the plan is, and the history matches the logs against it (see
 * `lib/history.ts`). So the sets are simply written out again, and the only
 * thing to settle is which exercise every card is — the one it was, one the
 * day archived and now gets back, or a new one. An exercise no card claims is
 * archived if anything was logged against it, and deleted if not.
 */
export async function saveExercises(
    _previous: DayState,
    data: FormData
): Promise<DayState> {
    const user = await requireUser();
    const t = await getT();
    const workoutId = str(data, 'workoutId');
    const parsed = readPlan(String(data.get('plan') ?? ''), t);
    if ('error' in parsed) return parsed;

    const routineId = await routineIdOfWorkout(workoutId);
    const routine = await requireEditableRoutine(routineId, user.id);

    // The active routine is the one on the home screen, so it has to stay
    // trainable — the same bar `setActiveRoutine` sets to get there. Any other
    // can still be saved half-written.
    if (routine.isActive) {
        const [problem] = workoutProblems({ exercises: parsed.exercises }, t);
        if (problem) return { error: t('error.activeDayIncomplete', problem) };
    }

    const existing = await prisma.exercise.findMany({
        where: { workoutId },
        // The plan before the archive: a name both hold resolves to the plan's.
        orderBy: [{ archived: 'asc' }, { order: 'asc' }],
        select: {
            id: true,
            name: true,
            archived: true,
            _count: { select: { logs: true } },
        },
    });
    const { ids, archive, remove } = matchExercises(
        existing.map(({ _count, ...exercise }) => ({
            ...exercise,
            logged: _count.logs > 0,
        })),
        parsed.exercises
    );

    await prisma.$transaction([
        prisma.exercise.deleteMany({ where: { id: { in: remove } } }),
        // With the sets it had: the history reads its logs against them.
        prisma.exercise.updateMany({
            where: { id: { in: archive } },
            data: { archived: true },
        }),
        ...parsed.exercises.map((exercise, order) => {
            const id = ids[order];
            const fields = {
                name: exercise.name,
                preview: exercise.preview,
                order,
                archived: false,
            };
            return id
                ? prisma.exercise.update({
                      where: { id },
                      data: {
                          ...fields,
                          sets: { deleteMany: {}, create: exercise.sets },
                      },
                  })
                : prisma.exercise.create({
                      data: {
                          ...fields,
                          workoutId,
                          sets: { create: exercise.sets },
                      },
                  });
        }),
    ]);

    const notice = await hideIncomplete(routine, routineId, t);

    // The page the editor is on, whichever kind it is: its badge and its list
    // of what is missing are drawn from what was just saved.
    revalidatePath(`${sectionOf(routine.kind)}/${routineId}`);
    revalidatePath(`/progress/${routineId}`);
    revalidatePath('/');

    const saved = await prisma.exercise.findMany({
        where: { workoutId, archived: false },
        orderBy: { order: 'asc' },
        select: {
            id: true,
            name: true,
            preview: true,
            sets: {
                orderBy: { order: 'asc' },
                select: {
                    repMode: true,
                    repMin: true,
                    repMax: true,
                    technique: true,
                    kind: true,
                    value: true,
                },
            },
        },
    });
    return { ok: true, saved, notice };
}

export async function renameWorkout(
    workoutId: string,
    _previous: FormState,
    data: FormData
): Promise<FormState> {
    const user = await requireUser();
    const t = await getT();
    const name = str(data, 'name');

    if (!name) return { error: t('error.workoutName') };
    if (name.length > NAME_MAX) return { error: t('error.nameTooLong') };
    const routineId = await routineIdOfWorkout(workoutId);
    const routine = await requireEditableRoutine(routineId, user.id);
    // A workout's one day carries the workout's name: it is renamed with it.
    if (toKind(routine.kind) !== 'routine')
        throw new Error(t('error.noAccess'));

    await prisma.workout.update({ where: { id: workoutId }, data: { name } });
    revalidatePath(`/routines/${routineId}`);
    return { ok: true };
}

/**
 * The routine's days in a new order, every one of them by id. Only before the
 * routine has started, like adding or deleting one: the cursor walks the days
 * by their order, so moving them after would change which day is today.
 *
 * The list has to be the routine's days exactly — a day deleted or added from
 * another screen since the modal opened turns the whole order away rather
 * than saving half of it. Writing 0..n-1 also closes any gaps a deletion left.
 */
export async function reorderWorkouts(routineId: string, ids: string[]) {
    const user = await requireUser();
    await requireUnstartedRoutine(routineId, user.id);

    const days = await prisma.workout.findMany({
        where: { routineId },
        select: { id: true },
    });
    const same =
        ids.length === days.length &&
        new Set(ids).size === ids.length &&
        days.every((day) => ids.includes(day.id));
    if (!same) throw new Error((await getT())('error.workoutNotFound'));

    await prisma.$transaction(
        ids.map((id, order) =>
            prisma.workout.update({ where: { id }, data: { order } })
        )
    );
    revalidatePath(`/routines/${routineId}`);
    // An active routine not yet started already shows its first day there.
    revalidatePath('/');
}

export async function deleteWorkout(workoutId: string): Promise<FormState> {
    const user = await requireUser();
    const t = await getT();
    const routineId = await routineIdOfWorkout(workoutId);
    const routine = await requireUnstartedRoutine(routineId, user.id);
    await prisma.workout.delete({ where: { id: workoutId } });
    const notice = await hideIncomplete(routine, routineId, t);
    revalidatePath(`/routines/${routineId}`);
    revalidatePath('/');
    return { ok: true, notice };
}

// ---------- training ----------

/** What is wrong with a set's numbers, if anything: the same for a set logged
    today as for one filled in from the history. */
const setValueError = (t: Translate, weight: number, reps: number) => {
    if (!Number.isFinite(weight) || weight < WEIGHT.min || weight > WEIGHT.max)
        return t('error.weight');
    if (!Number.isInteger(reps) || reps < REPS.min || reps > REPS.max)
        return t('error.reps');
};

/**
 * Opens a day's session, or hands back the one already there as it is.
 *
 * The `update` changes nothing, but has to be there: with an empty one, or
 * with a relation read along, Prisma looks and then inserts instead of using
 * `ON CONFLICT`, and of two screens opening the same day one fails.
 */
const openSession = (data: {
    userId: string;
    routineId: string;
    workoutId: string;
    week: number;
    backfilled?: boolean;
    completedAt?: Date;
}) => {
    const { userId, workoutId, week } = data;
    return prisma.workoutSession.upsert({
        where: { userId_workoutId_week: { userId, workoutId, week } },
        create: data,
        update: { week },
    });
};

/**
 * The set is named by its slot (`lib/history.ts`), not by its place in the
 * list: the plan can be edited while a screen is open on it, and a place sent
 * from before an edit could point at whichever set has moved into it since.
 */
export async function logSet(
    workoutId: string,
    week: number,
    exerciseId: string,
    slot: string,
    weight: number,
    reps: number,
    rawEffort?: string
) {
    const user = await requireUser();
    const effort: Effort = toEffort(rawEffort);
    const t = await getT();

    const invalid = setValueError(t, weight, reps);
    if (invalid) return { error: invalid };
    // It goes into the query below, which throws on what the column cannot hold.
    if (!Number.isInteger(week) || week < 1 || week > 2 ** 31 - 1)
        return { error: t('error.alreadyFinished') };

    // All it takes to judge the set, in one read: this runs between sets, with
    // the user waiting on it.
    const day = await prisma.workout.findUnique({
        where: { id: workoutId },
        include: {
            exercises: planExercises,
            routine: {
                include: {
                    workouts: {
                        orderBy: { order: 'asc' },
                        select: { id: true },
                    },
                },
            },
            sessions: {
                where: { userId: user.id, week },
                include: { logs: true },
            },
        },
    });
    if (!day) throw new Error(t('error.workoutNotFound'));
    const { exercises } = day;
    const routine = await requireOwner(day.routine, user.id);
    // Only the day on the home screen takes sets: a screen left open after it
    // was finished or moved on from must not write into a day behind it, nor
    // open one ahead.
    const days = routine.workouts.map((w) => w.id);
    if (!isOnScreen(routine, days, workoutId, week))
        return { error: t('error.alreadyFinished') };

    // A routine's day is usually opened by starting it (`startDay`); a workout's
    // time, by its first set. Opened here too either way: the session may be
    // gone by now — called off from another screen — or predate starting.
    const session =
        day.sessions[0] ??
        (await openSession({
            userId: user.id,
            routineId: routine.id,
            workoutId,
            week,
        }));
    // Read even when just opened: another screen may have got there first.
    const saved =
        day.sessions[0]?.logs ??
        (await prisma.setLog.findMany({ where: { sessionId: session.id } }));
    const logs = toLogs(saved, exercises);
    const complete = isSessionComplete(exercises, logs);
    // A day done in full stays open to a fix until it leaves the screen. One
    // closed with its blanks is taken up again first (`startDay`).
    if (session.completedAt && !complete)
        return { error: t('error.alreadyFinished') };

    const exercise = exercises.find((item) => item.id === exerciseId);
    // Shown on the day, never logged: the client never offers it either.
    if (!exercise || exercise.preview)
        return { error: t('error.wrongExercise') };
    const setIndex = setSlots(exercise.sets).indexOf(slot);
    if (setIndex < 0) return { error: t('error.planChanged') };
    const existing = saved.find(
        (log) => log.exerciseId === exerciseId && log.slot === slot
    );
    if (existing && isLockedLog(existing, session.leftAt))
        return { error: t('error.setLocked') };

    // Sequential order is enforced here, not only by disabling inputs on the client.
    if (!isSetEnabled(exercises, logs, exerciseId, setIndex)) {
        return { error: t('error.fillPrevious') };
    }

    await prisma.setLog.upsert({
        where: {
            sessionId_exerciseId_slot: {
                sessionId: session.id,
                exerciseId,
                slot,
            },
        },
        create: {
            sessionId: session.id,
            exerciseId,
            slot,
            weight,
            reps,
            effort,
            // The app's clock, like `leftAt`'s: the two are compared.
            createdAt: new Date(),
        },
        update: { weight, reps, effort },
    });

    (logs[exerciseId] ??= {})[setIndex] = { weight, reps, effort };

    // Closed by its last set, a fix after keeps when it was done. Nothing is
    // revalidated: the day stays on screen until the home screen is read again.
    if (!session.completedAt && isSessionComplete(exercises, logs)) {
        await prisma.workoutSession.update({
            where: { id: session.id },
            // `leftAt` stays: a day taken up again is not one sitting.
            data: { completedAt: new Date() },
        });
    }
}

/**
 * Filling in or fixing, from the history, a set of a week that is over — or
 * fixing one of a day of this week done in full and gone from the home screen.
 * The order of the sets is not asked for, as it is on the day itself: any of
 * them can be filled in.
 *
 * A set already logged only has its numbers changed: when it was logged stays
 * what it was, and so do the dates of its day. A day never trained has no
 * session yet, and gets one marked `backfilled`: its dates are today's, not
 * the day's, so nothing reads it as trained today.
 */
export async function logPastSet(
    workoutId: string,
    week: number,
    exerciseId: string,
    slot: string,
    weight: number,
    reps: number,
    rawEffort?: string
) {
    const user = await requireUser();
    const effort: Effort = toEffort(rawEffort);
    const t = await getT();

    const invalid = setValueError(t, weight, reps);
    if (invalid) return { error: invalid };

    const routineId = await routineIdOfWorkout(workoutId);
    const routine = await requireRoutine(routineId, user.id);
    // A week that is over, or a day of this one done in full that is not on
    // the home screen: the one there, and any left with blanks, are trained
    // and fixed from the home screen.
    const days = await dayIds(routineId);
    if (!Number.isInteger(week)) return { error: t('error.dayNotAvailable') };
    if (!isWeekClosed(routine.cursor, week, days.length)) {
        const done = await prisma.workoutSession.findUnique({
            where: {
                userId_workoutId_week: { userId: user.id, workoutId, week },
            },
            select: {
                logs: true,
                workout: { include: { exercises: planExercises } },
            },
        });
        const { exercises } = done?.workout ?? { exercises: [] };
        if (
            !isDayFixable(
                routine.cursor,
                week,
                days.indexOf(workoutId),
                days.length,
                days.indexOf(routine.pickedWorkoutId ?? ''),
                !!done &&
                    isSessionComplete(exercises, toLogs(done.logs, exercises))
            )
        )
            return { error: t('error.dayNotAvailable') };
    }

    // Checked before any session is opened, so a refused set leaves no empty
    // one behind.
    const plan = await prisma.workout.findUnique({
        where: { id: workoutId },
        include: { exercises: planExercises },
    });
    const exercise = plan?.exercises.find((item) => item.id === exerciseId);
    if (!exercise || exercise.preview)
        return { error: t('error.wrongExercise') };
    if (!setSlots(exercise.sets).includes(slot))
        return { error: t('error.planChanged') };

    // A day already trained keeps its session as it is; only one never
    // trained gets a new one, closed from the start: a day behind the cursor
    // is never under way.
    const session = await openSession({
        userId: user.id,
        routineId,
        workoutId,
        week,
        backfilled: true,
        completedAt: new Date(),
    });
    // A set already logged has only its numbers changed: `createdAt` keeps
    // when it was first logged. Two screens on the same set: the last save
    // is what stays, as with any edit.
    await prisma.setLog.upsert({
        where: {
            sessionId_exerciseId_slot: {
                sessionId: session.id,
                exerciseId,
                slot,
            },
        },
        create: {
            sessionId: session.id,
            exerciseId,
            slot,
            weight,
            reps,
            effort,
            // The app's clock, like `completedAt`'s: the two are compared.
            createdAt: new Date(),
        },
        update: { weight, reps, effort },
    });

    revalidatePath(`/progress/${routineId}`);
    // What the home screen shows as "last time" may be this set now.
    revalidatePath('/');
}

/**
 * Whether the day is the one the home screen trains. A workout's is the time
 * after the cursor while it is active; a routine's, the day of the cursor's
 * week shown there — picked, or the cursor's own. `days` in the order the
 * cursor walks them.
 */
function isOnScreen(
    routine: {
        kind: string;
        isActive: boolean;
        cursor: number;
        durationWeeks: number | null;
        pickedWorkoutId: string | null;
    },
    days: string[],
    workoutId: string,
    week: number
) {
    if (!routine.isActive) return false;
    if (toKind(routine.kind) === 'workout') return week === routine.cursor + 1;

    const position = positionFromCursor(
        routine.cursor,
        days.length,
        routine.durationWeeks
    );
    return position?.week === week && shownDayId(routine, days) === workoutId;
}

/**
 * Starting a routine's day on the home screen. The session is what says it was
 * started, so the day stays under way however the app is closed or left — and
 * its `startedAt` is when training began, not when the first set went in.
 * A workout is started on its own page (`startWorkout`) and never comes here.
 * A day left incomplete — picked, or the last of its week kept on screen — is
 * opened again, with what it had.
 *
 * `timeZone` is the client's, to tell whether the day is taken up again on
 * the calendar day it was left.
 */
export async function startDay(
    workoutId: string,
    week: number,
    timeZone?: string
) {
    const user = await requireUser();
    const routineId = await routineIdOfWorkout(workoutId);
    const routine = await requireRoutine(routineId, user.id, 'routine');
    const key = { userId_workoutId_week: { userId: user.id, workoutId, week } };
    const left = await prisma.workoutSession.findUnique({
        where: key,
        select: {
            id: true,
            completedAt: true,
            logs: true,
            workout: { include: { exercises: planExercises } },
        },
    });
    if (left?.completedAt) {
        // Only a day of this week left with blanks: a stale button on a day
        // done since, or a week behind, leaves the session as it was.
        const { exercises } = left.workout;
        const days = await dayIds(routineId);
        if (
            week !== currentWeek(routine.cursor, days.length) ||
            isSessionComplete(exercises, toLogs(left.logs, exercises))
        ) {
            revalidatePath('/');
            return { error: (await getT())('error.dayNotAvailable') };
        }
        // Taken up again the day it was left, it is the same sitting: what it
        // had stays open to a fix. On a later day, when it was left is kept
        // (`leftAt`), and what it had by then stays as it was. A `leftAt`
        // from an earlier day is never moved back, so nothing it locked opens.
        const sameDay =
            calendarDay(left.completedAt, timeZone) ===
            calendarDay(new Date(), timeZone);
        await prisma.workoutSession.updateMany({
            where: { id: left.id, completedAt: left.completedAt },
            data: sameDay
                ? { completedAt: null }
                : { leftAt: left.completedAt, completedAt: null },
        });
    } else {
        await openSession({ userId: user.id, routineId, workoutId, week });
    }
    revalidatePath('/');
}

/**
 * Finishing a started day with nothing logged: the day goes back to being read,
 * and leaves nothing behind. Only an empty session goes — a set logged from
 * another screen in the meantime keeps it, the day stays under way, and the
 * user is told. A day taken up again with nothing new is closed again as it
 * was left, its `leftAt` kept so what it locked stays locked.
 */
export async function cancelDay(workoutId: string, week: number) {
    const user = await requireUser();
    const where = { userId: user.id, workoutId, week, completedAt: null };
    const resumed = await prisma.workoutSession.findFirst({
        where: { ...where, leftAt: { not: null } },
        select: { id: true, leftAt: true },
    });
    const { count } = resumed?.leftAt
        ? await prisma.workoutSession.updateMany({
              where: {
                  id: resumed.id,
                  completedAt: null,
                  logs: { none: { createdAt: { gt: resumed.leftAt } } },
              },
              data: { completedAt: resumed.leftAt },
          })
        : await prisma.workoutSession.deleteMany({
              where: { ...where, logs: { none: {} } },
          });
    revalidatePath('/');
    if (count === 0) return { error: (await getT())('error.nothingToCancel') };
}

/** A routine's days in the order the cursor walks them. */
const dayIds = async (routineId: string) =>
    (
        await prisma.workout.findMany({
            where: { routineId },
            orderBy: { order: 'asc' },
            select: { id: true },
        })
    ).map((w) => w.id);

/** The day of the cursor's week on the home screen: the picked one, or the
    cursor's own. `days` in the order the cursor walks them. */
const shownDayId = (
    routine: { cursor: number; pickedWorkoutId: string | null },
    days: string[]
) =>
    days[
        shownDay(
            routine.cursor,
            days.length,
            days.indexOf(routine.pickedWorkoutId ?? '')
        )
    ];

/**
 * Training another day of this week instead of the one in order. Only before
 * the day on screen is started, and only a day of this week not done in full:
 * one still to come, or one left incomplete to take up again. The cursor stays
 * put (see `todayWorkout`), so picking its own day is going back to the order.
 */
export async function pickDay(routineId: string, workoutId: string) {
    const user = await requireUser();
    const t = await getT();
    const routine = await requireRoutine(routineId, user.id, 'routine');
    const workouts = await prisma.workout.findMany({
        where: { routineId },
        orderBy: { order: 'asc' },
        include: { exercises: planExercises },
    });
    const days = workouts.map((w) => w.id);
    const position = positionFromCursor(
        routine.cursor,
        days.length,
        routine.durationWeeks
    );
    const index = days.indexOf(workoutId);
    if (!routine.isActive || !position || index < 0)
        return { error: t('error.dayNotAvailable') };

    const sessions = await prisma.workoutSession.findMany({
        where: { userId: user.id, routineId, week: position.week },
        include: { logs: true },
    });
    const shown = shownDayId(routine, days);
    if (sessions.some((s) => s.workoutId === shown && !s.completedAt))
        return { error: t('error.dayStarted') };
    // A day done in full is shown among the days, but not one to pick.
    const choice = weekDays(routine.cursor, workouts, sessions).find(
        (c) => c.index === index && c.status !== 'done'
    );
    if (!choice) return { error: t('error.dayNotAvailable') };

    await prisma.$transaction([
        // A day left open behind the cursor — finished with blanks before
        // those were closed too — is closed, so it is read like any other
        // until started again.
        ...(choice.status === 'incomplete'
            ? [
                  prisma.workoutSession.updateMany({
                      where: {
                          userId: user.id,
                          workoutId,
                          week: position.week,
                          completedAt: null,
                      },
                      data: { completedAt: new Date() },
                  }),
              ]
            : []),
        prisma.routine.updateMany({
            where: { id: routineId, cursor: routine.cursor },
            data: {
                pickedWorkoutId:
                    index === position.workoutIndex ? null : workoutId,
            },
        }),
    ]);
    revalidatePath('/');
}

/**
 * Leaving the rest of this week and going on to the next one's first day. The
 * days left behind are behind the cursor now, so the history reads them as
 * not logged; one done ahead keeps what it has. Skipping the last week ends
 * the routine. Only before the day on screen is started, like `pickDay`.
 */
export async function skipWeek(routineId: string) {
    const user = await requireUser();
    const t = await getT();
    const routine = await requireRoutine(routineId, user.id, 'routine');
    const days = await dayIds(routineId);
    const position = positionFromCursor(
        routine.cursor,
        days.length,
        routine.durationWeeks
    );
    if (!routine.isActive || !position)
        return { error: t('error.routineFinished') };

    const underWay = await prisma.workoutSession.count({
        where: {
            userId: user.id,
            workoutId: shownDayId(routine, days),
            week: position.week,
            completedAt: null,
        },
    });
    if (underWay > 0) return { error: t('error.dayStarted') };

    await prisma.routine.updateMany({
        where: { id: routineId, cursor: routine.cursor },
        data: { cursor: position.week * days.length, pickedWorkoutId: null },
    });
    revalidatePath('/');
}

/** "Finish workout" with sets still blank, on a routine's day or a workout. */
export async function skipDay(routineId: string) {
    const user = await requireUser();
    const routine = await requireRoutine(routineId, user.id);
    return toKind(routine.kind) === 'workout'
        ? finishWorkoutRun(user.id, routine)
        : closeRoutineDay(user.id, routine);
}

/**
 * A routine's day under way, closed with its blanks: it can be taken up again
 * later in its week, with what it has. The home screen moves on from it the
 * next time it is read (`todayWorkout`), which revalidating does at once:
 * past it in the order, or back to the day the cursor stands on if it was
 * picked.
 */
async function closeRoutineDay(
    userId: string,
    routine: { id: string; cursor: number; pickedWorkoutId: string | null }
) {
    const days = await dayIds(routine.id);
    await prisma.$transaction([
        prisma.workoutSession.updateMany({
            where: {
                userId,
                workoutId: shownDayId(routine, days),
                week: currentWeek(routine.cursor, days.length),
                completedAt: null,
            },
            data: { completedAt: new Date() },
        }),
        ...(routine.pickedWorkoutId
            ? [
                  prisma.routine.updateMany({
                      where: {
                          id: routine.id,
                          pickedWorkoutId: routine.pickedWorkoutId,
                      },
                      data: { pickedWorkoutId: null },
                  }),
              ]
            : []),
    ]);
    revalidatePath('/');
}

/**
 * The time of a workout under way is over: it counts like a skipped day does,
 * with its blanks — unless nothing at all was logged — and the workout leaves
 * the home screen rather than starting over.
 */
async function finishWorkoutRun(
    userId: string,
    routine: { id: string; cursor: number; isActive: boolean }
) {
    // Only a workout under way can be finished: a stale button — it was
    // finished elsewhere, or closed by reading it once done — must not count
    // it twice.
    let finished = false;
    if (routine.isActive) {
        // A workout finished with nothing logged was never done: it is called
        // off rather than counted, and leaves no row in the history. The time
        // under way is the one after the cursor.
        const counts =
            (await prisma.setLog.count({
                where: {
                    session: {
                        routineId: routine.id,
                        userId,
                        week: routine.cursor + 1,
                    },
                },
            })) > 0;
        // Guarded on what was read, like `todayWorkout`: two screens finishing
        // at once both pass the check above, and only one of them may count.
        const { count } = await prisma.routine.updateMany({
            where: { id: routine.id, cursor: routine.cursor, isActive: true },
            data: {
                cursor: counts ? { increment: 1 } : undefined,
                isActive: false,
                pickedWorkoutId: null,
            },
        });
        finished = count > 0;
    }
    // Revalidated either way: a stale screen is refreshed to what is there now.
    revalidatePath('/');
    revalidatePath('/workouts');
    revalidatePath(`/workouts/${routine.id}`);
    if (!finished) return { error: (await getT())('error.alreadyFinished') };
}

// ---------- people on a routine ----------

/**
 * Who to add, looked up by name or username or a piece of one: the few closest.
 * Names are not unique, so the username is what tells two people apart.
 */
export async function findRoutineMember(
    routineId: string,
    username: string
): Promise<{ found?: FoundMember[]; error?: string }> {
    const user = await requireUser();
    await requireRoutine(routineId, user.id, 'routine');

    const answer = await lookUpUsers(username, user, 'error.memberSelf');
    if (answer.error !== undefined) return answer;

    const [members, invites] = await Promise.all([
        routineMembers(routineId),
        routineInvites(routineId),
    ]);

    const isIn = (people: { id: string }[], id: string) =>
        people.some((person) => person.id === id);
    return {
        found: answer.found.map((person) => ({
            ...person,
            standing: isIn(members, person.id)
                ? 'member'
                : isIn(invites, person.id)
                  ? 'invited'
                  : undefined,
        })),
    };
}

/**
 * Asking people in as members, all of them or none: once they accept they
 * read, keep a copy, and walk out. Nobody is let in without their say-so, so
 * this only leaves requests, which the people page lists as pending. Idempotent
 * on purpose — a double click is a no-op, the same way `toggleFollow` is.
 *
 * Whoever got in since they were picked is `gone` too: off the form's list, and
 * said, rather than told they were asked.
 */
export async function inviteRoutineMembers(
    routineId: string,
    userIds: string[]
): Promise<{ error: string; gone?: string[] } | void> {
    const user = await requireUser();
    await requireRoutine(routineId, user.id, 'routine');

    const checked = await checkRecipients(userIds, user.id, 'error.memberSelf');
    if (checked.error !== undefined) return checked;

    const members = await routineMembers(routineId);
    const gone = checked.ids.filter((id) =>
        members.some((member) => member.id === id)
    );
    if (gone.length > 0) {
        // The list on screen is from before they got in.
        revalidatePath(`/routines/${routineId}/people`);
        return { error: (await getT())('error.recipientsIn'), gone };
    }

    await prisma.$transaction(
        checked.ids.map((recipientId) =>
            prisma.routineRequest.upsert({
                where: requestKey('member', routineId, recipientId),
                create: { kind: 'member', routineId, recipientId },
                // Not empty, or two at once fail (see `openSession`).
                update: { kind: 'member' },
            })
        )
    );
    revalidatePath(`/routines/${routineId}/people`);
}

/** Taking back an invitation nobody has answered yet. A stale button — they
    answered in the meantime — is a no-op. */
export async function cancelRoutineInvite(routineId: string, userId: string) {
    const user = await requireUser();
    await requireRoutine(routineId, user.id);

    await prisma.routineRequest.deleteMany({
        where: { kind: 'member', routineId, recipientId: userId },
    });
    revalidatePath(`/routines/${routineId}/people`);
}

/**
 * Taking someone out, or walking out yourself. The owner needs nobody's say-so
 * to take a member out, and anyone may leave what they agreed to join.
 */
export async function removeRoutineMember(routineId: string, userId: string) {
    const user = await requireUser();
    const leaving = userId === user.id;
    if (!leaving) await requireRoutine(routineId, user.id);

    await prisma.routineMember.deleteMany({ where: { routineId, userId } });
    revalidatePath(`/routines/${routineId}/people`);
    revalidatePath(`/routines/${routineId}`);
    revalidatePath('/routines');

    if (leaving) redirect('/routines?tab=shared');
}

// ---------- requests ----------

/**
 * Saying yes: the write the creator asked for runs now, and the request goes
 * in the same transaction — a request answered twice, or taken back in the
 * meantime, is refused rather than written. Only the recipient can answer, so a request that is not
 * theirs is no request at all.
 *
 * ponytail: a sent routine is copied as it stands now, not as it was sent. It
 * locks once started, so the gap is edits made before then; snapshot the plan
 * on the request if that ever matters.
 */
export async function acceptRequest(requestId: string) {
    const user = await requireUser();
    const t = await getT();
    const request = await prisma.routineRequest.findFirst({
        where: { id: requestId, recipientId: user.id },
    });
    if (!request) return { error: t('error.requestNotFound') };

    const { routineId } = request;
    /** Runs the write and drops the request, or neither: false when another
        screen, or the creator taking it back, got to the request first. */
    const answer = async (write: Prisma.PrismaPromise<unknown>) => {
        try {
            await prisma.$transaction([
                write,
                prisma.routineRequest.delete({ where: { id: requestId } }),
            ]);
            return true;
        } catch (error) {
            // Nothing to delete.
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2025'
            )
                return false;
            throw error;
        }
    };

    if (request.kind === 'member') {
        const member = { routineId, userId: user.id };
        const done = await answer(
            prisma.routineMember.upsert({
                where: { routineId_userId: member },
                create: member,
                // Not empty, or two at once fail (see `openSession`).
                update: member,
            })
        );
        if (!done) return { error: t('error.requestNotFound') };
        revalidatePath(`/routines/${routineId}/people`);
        // The share badge shows on a private routine once somebody is in it.
        revalidatePath(`/routines/${routineId}`);
    } else {
        const routine = await routineDetail(routineId);
        if (!routine) return { error: t('error.routineNotFound') };
        // It was complete when sent, but it may have been edited since.
        if (!isRoutineComplete(routine, t))
            return { error: t('error.routineIncomplete') };

        const done = await answer(
            copyRoutine(
                routine,
                user.id,
                routine.name,
                request.addSender ? routine.creatorId : undefined
            )
        );
        if (!done) return { error: t('error.requestNotFound') };
    }
    // Either inbox, and the list the copy joins: a routine or a workout.
    revalidatePath('/routines/requests');
    revalidatePath('/routines');
    revalidatePath('/workouts/requests');
    revalidatePath('/workouts');
}

/** Saying no: the request goes and nothing else happens. A stale button is a
    no-op, the same way `toggleFollow` is. */
export async function declineRequest(requestId: string) {
    const user = await requireUser();
    await prisma.routineRequest.deleteMany({
        where: { id: requestId, recipientId: user.id },
    });
    revalidatePath('/routines/requests');
    revalidatePath('/routines');
    revalidatePath('/workouts/requests');
    revalidatePath('/workouts');
}

// ---------- follows ----------

/**
 * Follow or unfollow someone. Both halves are written so they do not care what
 * was there before: a second click on a stale button is a no-op rather than an
 * error, and the composite key means the row can never be stored twice.
 */
export async function toggleFollow(userId: string, follow: boolean) {
    const user = await requireUser();
    if (userId === user.id)
        return { error: (await getT())('error.followSelf') };

    const pair = { followerId: user.id, followingId: userId };
    if (follow)
        await prisma.follow.upsert({
            where: { followerId_followingId: pair },
            create: pair,
            // Not empty, or two at once fail (see `openSession`).
            update: pair,
        });
    else await prisma.follow.deleteMany({ where: pair });

    // Both profiles move — theirs gains a follower, yours gains a following —
    // and so does any follows list either of them shows up in. The pattern
    // covers the lot; naming the two ids would miss a third user's list.
    revalidatePath('/profile/[id]', 'layout');
}
