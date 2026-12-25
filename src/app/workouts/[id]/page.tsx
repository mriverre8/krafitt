import {
    deleteRoutine,
    duplicateRoutine,
    findRecipient,
    renameRoutine,
    saveExercises,
    saveRoutine,
    sendRoutine,
    setRoutineVisibility,
    startWorkout,
} from '@/app/actions';
import {
    EditModeBackButton,
    EditModeProvider,
    EditModeToggle,
    HiddenWhileEditing,
    WhenEditing,
    WhenNotEditing,
} from '@/components/routine/edit-mode';
import { RoutineOptions } from '@/components/routine/routine-options';
import { ActionButton } from '@/components/ui/action-button';
import { HistoryLink } from '@/components/ui/history-link';
import { PersonCard } from '@/components/profile/person-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { FinishWorkoutButton } from '@/components/workout/finish-workout-button';
import { WorkoutEditor } from '@/components/workout/workout-editor';
import { getT } from '@/i18n/server';
import { currentUser } from '@/lib/auth';
import { toLogs } from '@/lib/history';
import {
    filledSets,
    flatSets,
    isRoutineFinished,
    isSessionComplete,
    routineStatus,
    toKind,
} from '@/lib/progress';
import {
    activeRoutine,
    leaveDoneWorkout,
    retiredExerciseNames,
    sessionLogs,
    routineDetail,
} from '@/lib/queries';
import {
    cardClass,
    doneActionClass,
    labelClass,
    secondaryActionClass,
    startActionClass,
    stopActionClass,
    pairClass,
} from '@/lib/ui';
import {
    isRoutineComplete,
    workoutFaults,
    workoutProblems,
} from '@/lib/validate';
import { CircleCheck, Play } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';

/**
 * One workout: a routine of a single day, done as many times as one likes,
 * edited between one time and the next, never while it is being done.
 *
 * Its owner's to train, edit and share. Made public, anyone holding the
 * address may read it and keep a copy — the plan, never the owner's sessions.
 */
export default async function WorkoutPage({
    params,
}: PageProps<'/workouts/[id]'>) {
    const { id } = await params;
    const user = await currentUser();
    if (!user) redirect('/');

    const [workout, t] = await Promise.all([routineDetail(id), getT()]);
    if (!workout || toKind(workout.kind) !== 'workout') notFound();
    const owner = workout.creatorId === user.id;
    const complete = isRoutineComplete(workout, t);
    // Public opens the plan to anyone, once it is complete.
    if (!owner && !(workout.isPublic && complete)) notFound();

    // Made with its one day, and it can never lose it.
    const day = workout.workouts[0];
    if (!day) notFound();

    // The time under way, for its finish button to word itself by.
    const logs = toLogs(
        owner && workout.isActive
            ? await sessionLogs(user.id, day.id, workout.cursor + 1)
            : [],
        day.exercises
    );
    // Done in full, the time is over once it is read again: here, as on the
    // home screen (`todayWorkout`), so it is not left under way and closed to
    // editing.
    const over = isSessionComplete(day.exercises, logs);
    if (over) await leaveDoneWorkout(workout.id, workout.cursor);
    const times = workout.cursor + (over ? 1 : 0);

    // Whether its owner is doing it now is theirs to know.
    const inProgress = owner && workout.isActive && !over;
    const status = routineStatus({
        isActive: inProgress,
        finished: false,
        canActivate: complete,
    });

    const [retired, onHome] = await Promise.all([
        owner && !inProgress ? retiredExerciseNames(workout.id) : undefined,
        owner && status === 'pending' ? activeRoutine(user.id) : null,
    ]);
    // Starting takes the home screen from whatever is on it. A routine still
    // being trained loses its place, and is named before it does; a workout
    // under way is not pushed aside at all — the server says so instead.
    const displaced =
        onHome &&
        toKind(onHome.kind) === 'routine' &&
        !isRoutineFinished(
            onHome.cursor,
            onHome._count.workouts,
            onHome.durationWeeks
        )
            ? onHome
            : null;

    return (
        <EditModeProvider>
            <div className="space-y-6">
                <header>
                    <EditModeBackButton fallback="/workouts" />
                    <h1 className="display mt-5 text-6xl">{workout.name}</h1>
                    <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="text-muted min-w-0 text-sm font-medium">
                            {owner
                                ? // Whether it is out there is the owner's to
                                  // read off the same line as the rest: anyone
                                  // else is only ever shown a public one.
                                  `${t('workouts.meta', {
                                      exercises: day.exercises.length,
                                      times,
                                  })} · ${t(
                                      workout.isPublic
                                          ? 'workout.public'
                                          : 'workout.private'
                                  )}`
                                : t('workouts.exercises', {
                                      exercises: day.exercises.length,
                                  })}
                        </p>
                        <div className="flex shrink-0 items-center gap-4">
                            <HiddenWhileEditing>
                                <RoutineOptions
                                    kind="workout"
                                    name={workout.name}
                                    rename={
                                        owner
                                            ? renameRoutine.bind(
                                                  null,
                                                  workout.id
                                              )
                                            : undefined
                                    }
                                    onDuplicate={
                                        owner
                                            ? duplicateRoutine.bind(
                                                  null,
                                                  workout.id
                                              )
                                            : undefined
                                    }
                                    onDelete={
                                        owner
                                            ? deleteRoutine.bind(
                                                  null,
                                                  workout.id
                                              )
                                            : undefined
                                    }
                                    onSave={
                                        owner
                                            ? undefined
                                            : saveRoutine.bind(null, workout.id)
                                    }
                                    isPublic={workout.isPublic}
                                    setVisibility={
                                        owner && (complete || workout.isPublic)
                                            ? setRoutineVisibility.bind(
                                                  null,
                                                  workout.id
                                              )
                                            : undefined
                                    }
                                    send={
                                        owner && complete
                                            ? {
                                                  find: findRecipient.bind(
                                                      null,
                                                      workout.id
                                                  ),
                                                  send: sendRoutine.bind(
                                                      null,
                                                      workout.id
                                                  ),
                                              }
                                            : undefined
                                    }
                                />
                            </HiddenWhileEditing>
                        </div>
                    </div>
                </header>

                {/* One block: whose it is or what state it is in, the
                    moves, and the note under them. Nearer each other
                    than the page’s own rhythm would put them, because
                    they are one thing to read. */}
                <div className="space-y-3">
                    {!owner ? (
                        // Whose workout this is, as the person rather than as a
                        // line of type: it is the first thing worth knowing about
                        // a workout you did not write, and the way to the rest of
                        // their work.
                        <div className="space-y-2">
                            <p className={labelClass}>{t('workout.by')}</p>
                            <PersonCard
                                id={workout.creatorId}
                                name={workout.creator.name}
                                username={workout.creator.username}
                                image={workout.creator.image}
                            />
                        </div>
                    ) : !complete ? (
                        <StatusBadge
                            status="incomplete"
                            kind="workout"
                        />
                    ) : null}

                    {/* Everything the owner can do with the workout, in one column
                        under its name: the move the page is for at the bottom,
                        where a thumb lands, and above it the log and the way into
                        editing. A time under way says so by offering its end
                        rather than by wearing a badge — and it is the one time
                        nothing here can be edited. */}
                    {owner && (
                        <div className="flex flex-wrap gap-2">
                            {!inProgress && (
                                <EditModeToggle
                                    className={`${secondaryActionClass} ${pairClass}`}
                                    editingClassName={`${doneActionClass} ${pairClass}`}
                                />
                            )}
                            <WhenNotEditing>
                                {complete && (inProgress || times > 0) && (
                                    <HistoryLink
                                        routineId={workout.id}
                                        className={`${secondaryActionClass} ${pairClass}`}
                                    />
                                )}
                                {complete &&
                                    (inProgress ? (
                                        <FinishWorkoutButton
                                            routineId={workout.id}
                                            done={filledSets(
                                                day.exercises,
                                                logs
                                            )}
                                            total={
                                                flatSets(day.exercises).length
                                            }
                                            className={stopActionClass}
                                        />
                                    ) : (
                                        <ActionButton
                                            action={startWorkout.bind(
                                                null,
                                                workout.id
                                            )}
                                            confirm={
                                                displaced
                                                    ? {
                                                          title: t(
                                                              'workout.start'
                                                          ),
                                                          message: t(
                                                              'workout.startConfirm',
                                                              {
                                                                  name: displaced.name,
                                                              }
                                                          ),
                                                          confirmLabel:
                                                              t(
                                                                  'workout.start'
                                                              ),
                                                          danger: false,
                                                      }
                                                    : undefined
                                            }
                                            className={startActionClass}
                                        >
                                            <Play
                                                size={14}
                                                aria-hidden
                                            />
                                            {t('workout.start')}
                                        </ActionButton>
                                    ))}
                            </WhenNotEditing>
                        </div>
                    )}

                    {/* Under the button, where it reads as a note on it: the
                        workout is whole, so the one thing left is to do it. Only
                        while editing — out of edit mode the button says as
                        much. */}
                    {owner && complete && !inProgress && (
                        <WhenEditing>
                            <p className="text-done-ink flex items-center gap-2 text-sm font-semibold">
                                <CircleCheck
                                    size={16}
                                    aria-hidden
                                />
                                {t('workout.ready')}
                            </p>
                        </WhenEditing>
                    )}
                </div>

                <WorkoutEditor
                    workout={{
                        id: day.id,
                        name: day.name,
                        exercises: day.exercises,
                    }}
                    problems={
                        day.exercises.length > 0 ? workoutProblems(day, t) : []
                    }
                    faults={workoutFaults(day.exercises)}
                    retired={retired?.[day.id]}
                    saveExercises={saveExercises}
                    // An active one is refused instead, and stays public.
                    hides={
                        workout.isPublic && !workout.isActive
                            ? 'workout'
                            : undefined
                    }
                    empty={
                        <div className={cardClass}>
                            <h2 className="display text-3xl">
                                {t('workout.emptyTitle')}
                            </h2>
                            <p className="text-muted mt-2 text-sm md:text-base">
                                {t('workout.emptyBody')}
                            </p>
                        </div>
                    }
                />
            </div>
        </EditModeProvider>
    );
}
