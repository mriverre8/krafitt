import type { RepSpec } from './reps';
import type { KindedSet } from './sets';

/**
 * Shape returned by every form server action, consumed by useActionState.
 * A form that keeps its own state clears it on `ok`, and on `error` it holds
 * on to whatever the user typed. `notice` is something else the action did on
 * the way, that the user has to be told about.
 */
export type FormState = { error?: string; ok?: true; notice?: string };

export type FormAction = (
    previous: FormState,
    data: FormData
) => Promise<FormState>;

/** Someone a search by name or username turned up. */
export type FoundUser = {
    id: string;
    name: string;
    username: string;
    image: string | null;
};

/** `standing` is there for someone who is already in the routine, or was asked
    and has not answered: shown, so the search is not a mystery, but not to be
    added again. */
export type FoundMember = FoundUser & { standing?: 'member' | 'invited' };

/** What searching for someone to add answers with, closest first. */
export type MemberSearchState = FormState & {
    found?: FoundMember[];
};

/** One exercise as the database holds it. The kind is optional only so that a
    plain working set can be written without it — the database always has one.
    A null technique is a set that was never given one. `preview` — shown on
    the day, never logged — is optional the same way. */
export type SavedExercise = {
    id: string;
    name: string;
    preview?: boolean;
    sets: (RepSpec & KindedSet & { technique: string | null })[];
};

/**
 * What saving a day answers with: the day as it now stands, trimmed and with
 * ids handed out. The editor starts again from this rather than from its props,
 * which do not always catch up — a technique saved with nothing but spaces in
 * it leaves the stored day byte for byte as it was, so there is nothing in a
 * prop for the editor to notice.
 */
export type DayState = FormState & { saved?: SavedExercise[] };

export type DayAction = (
    previous: DayState,
    data: FormData
) => Promise<DayState>;
