import {
    addWorkoutTo,
    deactivateRoutine,
    deleteRoutine,
    deleteWorkout,
    duplicateRoutine,
    findRecipient,
    removeRoutineMember,
    saveRoutine,
    sendRoutine,
    renameRoutine,
    renameWorkout,
    reorderWorkouts,
    saveExercises,
    setActiveRoutine,
    setRoutineDuration,
    setRoutineVisibility,
} from '@/app/actions';
import { ActionButton } from '@/components/ui/action-button';
import {
    EditModeBackButton,
    EditModeProvider,
    EditModeToggle,
    HiddenWhileEditing,
    WhenEditing,
    WhenNotEditing,
} from '@/components/routine/edit-mode';
import { EmptyRoutine } from '@/components/routine/empty-routine';
import { PersonCard } from '@/components/profile/person-card';
import { HistoryLink } from '@/components/ui/history-link';
import { RoutineDays } from '@/components/routine/routine-days';
import { RoutineOptions } from '@/components/routine/routine-options';
import { getT } from '@/i18n/server';
import { currentUser } from '@/lib/auth';
import { WEEKS } from '@/lib/constants';
import {
    currentWeek,
    isRoutineFinished,
    isRoutineLocked,
    positionFromCursor,
    toKind,
} from '@/lib/progress';
import { isMember, retiredExerciseNames, routineDetail } from '@/lib/queries';
import {
    badgeClass,
    doneActionClass,
    finishedActionClass,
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
import { CircleCheck, Pause, Play } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';

export default async function RoutinePage({
    params,
}: PageProps<'/routines/[id]'>) {
    const { id } = await params;
    const user = await currentUser();
    if (!user) redirect('/');

    const [routine, t] = await Promise.all([routineDetail(id), getT()]);
    // A workout has a page of its own.
    if (!routine || toKind(routine.kind) === 'workout') notFound();

    // One extra lookup, and only for someone who did not write the routine.
    const owner = routine.creatorId === user.id;
    const member = !owner && (await isMember(id, user.id));
    const complete = isRoutineComplete(routine, t);
    // Public opens the plan to anyone, once it is complete; being let in opens
    // it to one named person as it stands, and opens the log along with it.
    if (!owner && !member && !(routine.isPublic && complete)) notFound();

    const finished = isRoutineFinished(
        routine.cursor,
        routine.workouts.length,
        routine.durationWeeks
    );
    const locked = isRoutineLocked({
        ...routine,
        sessionCount: routine._count.sessions,
    });
    // Someone the routine was shared with lands on the day being trained.
    const historyDay = member
        ? positionFromCursor(
              routine.cursor,
              routine.workouts.length,
              routine.durationWeeks
          )?.workoutIndex
        : undefined;

    // Exercises and sets stay open until the routine is over; days only until
    // it starts, since the cursor counts them by position.
    const editable = owner && !finished;
    const addDay =
        locked || !owner ? undefined : addWorkoutTo.bind(null, routine.id);
    const retired = editable ? await retiredExerciseNames(routine.id) : {};

    // The log is there for anyone who trains the routine, once it has been
    // trained; the move that starts or pauses it is the owner's, and only
    // while there is still something left to train.
    const showHistory = (owner || member) && locked && complete;
    const showMainAction = owner && complete && !finished;
    // Where the move would be once there is none left to make: the owner of a
    // routine that has run its course reads that off the same slot.
    const showFinished = owner && complete && finished;

    const durationFloor = currentWeek(routine.cursor, routine.workouts.length);
    const duration =
        routine.durationWeeks !== null &&
        !finished &&
        durationFloor <= WEEKS.max
            ? {
                  weeks: routine.durationWeeks,
                  min: durationFloor,
                  save: setRoutineDuration.bind(null, routine.id),
              }
            : undefined;

    return (
        <EditModeProvider>
            <div className="space-y-6">
                <header>
                    <EditModeBackButton fallback="/routines" />
                    <h1 className="display mt-5 text-6xl">{routine.name}</h1>
                    <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="text-muted min-w-0 text-sm font-medium">
                            {routine.durationWeeks === null
                                ? t('routine.metaOpen', {
                                      days: routine.workouts.length,
                                  })
                                : t('routine.meta', {
                                      weeks: routine.durationWeeks,
                                      days: routine.workouts.length,
                                  })}
                            {/* Whether it is out there is the owner's to read
                                off the same line: anyone else is only ever
                                shown a routine already public, or one they
                                were let into. */}
                            {owner &&
                                ` · ${t(
                                    routine.isPublic
                                        ? 'routine.public'
                                        : 'routine.private'
                                )}`}
                        </p>
                        <div className="flex shrink-0 items-center gap-4">
                            <HiddenWhileEditing>
                                <RoutineOptions
                                    name={routine.name}
                                    rename={
                                        !owner || finished
                                            ? undefined
                                            : renameRoutine.bind(
                                                  null,
                                                  routine.id
                                              )
                                    }
                                    onDelete={
                                        owner
                                            ? deleteRoutine.bind(
                                                  null,
                                                  routine.id
                                              )
                                            : undefined
                                    }
                                    onDuplicate={
                                        owner
                                            ? duplicateRoutine.bind(
                                                  null,
                                                  routine.id
                                              )
                                            : undefined
                                    }
                                    duration={owner ? duration : undefined}
                                    people={
                                        owner
                                            ? {
                                                  href: `/routines/${routine.id}/people`,
                                                  count: routine._count.members,
                                              }
                                            : undefined
                                    }
                                    onSave={
                                        !owner && (routine.isPublic || member)
                                            ? saveRoutine.bind(null, routine.id)
                                            : undefined
                                    }
                                    send={
                                        owner && complete
                                            ? {
                                                  find: findRecipient.bind(
                                                      null,
                                                      routine.id
                                                  ),
                                                  send: sendRoutine.bind(
                                                      null,
                                                      routine.id
                                                  ),
                                              }
                                            : undefined
                                    }
                                    exportHref={
                                        complete
                                            ? `/routines/${routine.id}/export`
                                            : undefined
                                    }
                                    onLeave={
                                        member
                                            ? removeRoutineMember.bind(
                                                  null,
                                                  routine.id,
                                                  user.id
                                              )
                                            : undefined
                                    }
                                    isPublic={routine.isPublic}
                                    setVisibility={
                                        owner && (complete || routine.isPublic)
                                            ? setRoutineVisibility.bind(
                                                  null,
                                                  routine.id
                                              )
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
                        // Whose plan this is, as the person rather than as a line
                        // of type: it is the first thing worth knowing about a
                        // routine you did not write, and the way to the rest of
                        // their work.
                        <div className="space-y-2">
                            <p className={labelClass}>{t('routine.by')}</p>
                            <PersonCard
                                id={routine.creatorId}
                                name={routine.creator.name}
                                username={routine.creator.username}
                                image={routine.creator.image}
                            />
                            {!complete && (
                                <p
                                    className={`${badgeClass} border-line text-muted border border-dashed`}
                                >
                                    {t('routines.incomplete')}
                                </p>
                            )}
                        </div>
                    ) : !complete ? (
                        <p
                            className={`${badgeClass} border-line text-muted border border-dashed`}
                        >
                            {t('routines.incomplete')}
                        </p>
                    ) : null}

                    {/* Everything that can be done with the routine, in one column
                        under its name: the move it is for at the bottom, where a
                        thumb lands, and above it the log and the way into editing.
                        A routine being trained says so by offering the pause
                        rather than by wearing a badge. Each row outlives the
                        others — a routine that is over has no move left but keeps
                        its log, and someone let into one never had either. */}
                    {(editable ||
                        showHistory ||
                        showMainAction ||
                        showFinished) && (
                        <div className="flex flex-wrap gap-2">
                            {editable && (
                                <EditModeToggle
                                    className={`${secondaryActionClass} ${pairClass}`}
                                    editingClassName={`${doneActionClass} ${pairClass}`}
                                />
                            )}
                            <WhenNotEditing>
                                {showHistory && (
                                    <HistoryLink
                                        routineId={routine.id}
                                        day={historyDay}
                                        className={`${secondaryActionClass} ${pairClass}`}
                                    />
                                )}
                                {showMainAction &&
                                    (routine.isActive ? (
                                        <ActionButton
                                            action={deactivateRoutine.bind(
                                                null,
                                                routine.id
                                            )}
                                            success={t('toast.deactivated', {
                                                name: routine.name,
                                            })}
                                            className={stopActionClass}
                                        >
                                            <Pause
                                                size={14}
                                                aria-hidden
                                            />
                                            {t('routine.pause')}
                                        </ActionButton>
                                    ) : (
                                        <ActionButton
                                            action={setActiveRoutine.bind(
                                                null,
                                                routine.id
                                            )}
                                            success={t('toast.activated', {
                                                name: routine.name,
                                            })}
                                            className={startActionClass}
                                        >
                                            <Play
                                                size={14}
                                                aria-hidden
                                            />
                                            {/* Here `locked` is progress and
                                                nothing else: the routine is not
                                                active in this branch, so what
                                                locked it is a session already
                                                trained. */}
                                            {t(
                                                locked
                                                    ? 'routine.resume'
                                                    : 'routine.start'
                                            )}
                                        </ActionButton>
                                    ))}
                                {/* In the slot the move would be in, and in
                                    its shape: nothing left to press, so it is
                                    a readout and not a button. */}
                                {showFinished && (
                                    <p className={finishedActionClass}>
                                        <CircleCheck
                                            size={14}
                                            aria-hidden
                                        />
                                        {t('routine.finished')}
                                    </p>
                                )}
                            </WhenNotEditing>
                        </div>
                    )}

                    {/* Under the button, where it reads as a note on it: the plan
                        is whole, so the one thing left is to train it. Only while
                        editing — out of edit mode the button says as much. */}
                    {editable && complete && (
                        <WhenEditing>
                            <p className="text-done-ink flex items-center gap-2 text-sm font-semibold">
                                <CircleCheck
                                    size={16}
                                    aria-hidden
                                />
                                {t('validate.ok')}
                            </p>
                        </WhenEditing>
                    )}
                </div>
                {routine.workouts.length === 0 && (
                    <EmptyRoutine addDay={addDay} />
                )}

                <RoutineDays
                    addDay={addDay}
                    // See `hideIncomplete`. The active routine does not get
                    // that far: an incomplete day of it is refused.
                    hidesIncomplete={routine.isPublic && !routine.isActive}
                    days={routine.workouts.map((workout) => ({
                        id: workout.id,
                        name: workout.name,
                        exercises: workout.exercises,
                        problems: workoutProblems(workout, t),
                        faults: workoutFaults(workout.exercises),
                        retired: retired[workout.id] ?? [],
                    }))}
                    saveExercises={saveExercises}
                    renameWorkout={renameWorkout}
                    onDeleteWorkout={locked ? undefined : deleteWorkout}
                    reorderDays={
                        locked || !owner
                            ? undefined
                            : reorderWorkouts.bind(null, routine.id)
                    }
                />
            </div>
        </EditModeProvider>
    );
}
