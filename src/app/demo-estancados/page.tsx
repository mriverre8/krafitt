// TEMPORAL: ejemplo con datos ficticios para ver los estancados. Borrar esta
// carpeta antes de hacer commit.
import { RoutineProgress } from '@/components/history/routine-progress';
import { routineStats } from '@/lib/stats';
import { notFound } from 'next/navigation';

/** Cada ejercicio con el [peso, reps] de su serie, semana a semana. */
type Log = [weight: number, reps: number];
const plan: { name: string; exercises: Record<string, Log[]> }[] = [
    {
        name: 'Empuje',
        exercises: {
            'Press banca': [
                [70, 8],
                [72.5, 8],
                [75, 8],
                [77.5, 8],
                [80, 8],
            ],
            'Press militar': [
                [40, 8],
                [42.5, 8],
                [42.5, 8],
                [42.5, 7],
                [42.5, 8],
            ],
            'Elevaciones laterales': [
                [10, 12],
                [10, 13],
                [10, 14],
                [12, 12],
                [12, 13],
            ],
        },
    },
    {
        name: 'Tirón',
        exercises: {
            Dominadas: [
                [0, 6],
                [0, 7],
                [0, 8],
                [0, 9],
                [0, 10],
            ],
            'Remo con barra': [
                [60, 8],
                [62.5, 8],
                [65, 8],
                [67.5, 8],
                [70, 8],
            ],
            'Curl con barra': [
                [30, 10],
                [30, 10],
                [30, 10],
                [30, 9],
                [30, 9],
            ],
        },
    },
    {
        name: 'Pierna',
        exercises: {
            Sentadilla: [
                [100, 5],
                [100, 5],
                [100, 5],
                [100, 5],
                [100, 5],
            ],
            'Peso muerto rumano': [
                [80, 8],
                [85, 8],
                [90, 8],
                [95, 8],
                [100, 8],
            ],
        },
    },
];

const days = plan.map((day, d) => {
    const entries = Object.entries(day.exercises);
    return {
        id: `d${d}`,
        name: day.name,
        exercises: entries.map(([name], e) => ({
            id: `d${d}e${e}`,
            name,
            sets: [
                { repMode: 'range', repMin: 6, repMax: 10, technique: null },
            ],
        })),
        weeks: Object.fromEntries(
            [0, 1, 2, 3, 4].map((w) => [
                w + 1,
                Object.fromEntries(
                    entries.map(([, logs], e) => [
                        `d${d}e${e}`,
                        { 0: { weight: logs[w][0], reps: logs[w][1] } },
                    ])
                ),
            ])
        ),
    };
});

export default function DemoPage() {
    if (process.env.NODE_ENV === 'production') notFound();
    return (
        <div className="space-y-6">
            <h1 className="display text-6xl">Ejemplo</h1>
            <RoutineProgress
                days={days}
                durationWeeks={8}
                cursor={15}
                week={6}
                stats={routineStats(days, [], 15)}
            />
        </div>
    );
}
