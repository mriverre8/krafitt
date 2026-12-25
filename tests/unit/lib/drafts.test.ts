import { createT, dictionaries } from '@/i18n/config';
import {
    emptyExercise,
    emptySet,
    moveExercise,
    toDrafts,
    toPlan,
} from '@/lib/drafts';
import { workoutProblems } from '@/lib/validate';
import { describe, expect, it } from 'vitest';

describe('toDrafts', () => {
    it('gives an empty day one blank exercise to start from', () => {
        expect(toDrafts([])).toEqual([emptyExercise]);
    });

    // A workout opens empty and is filled in from the add button.
    it('leaves an empty day empty when asked to', () => {
        expect(toDrafts([], false)).toEqual([]);
    });

    it('reads a stored exercise back into the form', () => {
        expect(
            toDrafts([
                {
                    id: 'e1',
                    name: 'Bench press',
                    preview: false,
                    sets: [
                        {
                            repMode: 'fixed',
                            repMin: 8,
                            repMax: null,
                            technique: 'Top set',
                        },
                    ],
                },
            ])
        ).toEqual([
            {
                id: 'e1',
                name: 'Bench press',
                preview: false,
                sets: [
                    {
                        kind: 'normal',
                        mode: 'fixed',
                        repMin: '8',
                        repMax: '',
                        value: '',
                        technique: 'Top set',
                    },
                ],
            },
        ]);
    });

    // Every field is a string in the form, blanks and all, so a day can be
    // written a bit at a time — and a set with nothing on it has to survive the
    // trip rather than come back as a set that says AMRAP.
    it('turns everything the day has not filled in into a blank', () => {
        expect(
            toDrafts([
                {
                    id: 'e1',
                    name: '',
                    preview: false,
                    sets: [
                        {
                            repMode: 'range',
                            repMin: null,
                            repMax: null,
                            technique: null,
                        },
                    ],
                },
            ])[0].sets[0]
        ).toEqual(emptySet);
    });

    // A drop is an ordinary row carrying its own amount, and the amount comes
    // back as the string its field holds.
    it('keeps a drop or rest-pause row as the row it is', () => {
        expect(
            toDrafts([
                {
                    id: 'e1',
                    name: 'Bench press',
                    preview: false,
                    sets: [
                        {
                            repMode: 'amrap',
                            repMin: null,
                            repMax: null,
                            technique: null,
                            kind: 'drop',
                            value: 30,
                        },
                    ],
                },
            ])[0].sets[0]
        ).toMatchObject({ kind: 'drop', mode: 'amrap', value: '30' });
    });

    // The mode is a string in the database, so anything unreadable has to land
    // somewhere — and a range is the one mode that shows both boxes, which is
    // what makes a bad value visible rather than quietly read as AMRAP.
    it('falls back to a range when the stored mode is not one', () => {
        expect(
            toDrafts([
                {
                    id: 'e1',
                    name: 'Bench press',
                    preview: false,
                    sets: [
                        {
                            repMode: 'nonsense',
                            repMin: 4,
                            repMax: 6,
                            technique: null,
                        },
                    ],
                },
            ])[0].sets[0].mode
        ).toBe('range');
    });
});

describe('moveExercise', () => {
    const day = ['A', 'B', 'C'].map((name) => ({ ...emptyExercise, name }));
    const names = (drafts: typeof day) => drafts.map((draft) => draft.name);

    it('moves one exercise up or down, the rest closing ranks', () => {
        expect(names(moveExercise(day, 2, 1))).toEqual(['A', 'C', 'B']);
        expect(names(moveExercise(day, 0, 1))).toEqual(['B', 'A', 'C']);
        expect(names(moveExercise(day, 0, 2))).toEqual(['B', 'C', 'A']);
    });

    it('leaves the day alone when the move runs off either end', () => {
        expect(moveExercise(day, 0, -1)).toBe(day);
        expect(moveExercise(day, 2, 3)).toBe(day);
    });
});

// What the editor warns about before a save has to be what the server finds
// missing after it.
describe('toPlan', () => {
    const reps = { ...emptySet, repMin: '8', repMax: '10' };
    const missing = (...sets: (typeof emptySet)[]) =>
        workoutProblems(
            { exercises: toPlan([{ ...emptyExercise, name: 'Squat', sets }]) },
            createT(dictionaries.en)
        ).map((problem) => problem.what);

    it('is whole once every field that matters is filled in', () => {
        expect(
            missing(
                reps,
                { ...reps, kind: 'drop' },
                { ...reps, technique: 'Top set' },
                { ...reps, kind: 'rest', value: '15' },
                { ...emptySet, mode: 'time', repMin: '30' },
                { ...emptySet, mode: 'amrap' }
            )
        ).toEqual([]);
    });

    it.each([
        ['blank reps', [emptySet]],
        ['a range that runs backwards', [{ ...reps, repMin: '12' }]],
        ['a zero', [{ ...reps, repMin: '0' }]],
        ['a technique never named', [{ ...reps, technique: ' ' }]],
        ['a pause never given', [reps, { ...reps, kind: 'rest' as const }]],
    ])('has a hole for %s', (_, sets) => {
        expect(missing(...sets)).toHaveLength(1);
    });

    it('has a hole for a day with nothing on it', () => {
        expect(toPlan([emptyExercise])).toMatchObject([
            { name: '', sets: [{ repMin: null, repMax: null }] },
        ]);
    });
});
