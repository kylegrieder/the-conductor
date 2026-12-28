export interface Direction {
    // The average wait in minutes, which sets the tempo.
    readonly average: number;
    readonly talking: boolean;
    // Whether anyone has asked for him.
    readonly performing: boolean;
    readonly calm: boolean;
}

export interface Pose {
    readonly drawing: number;
    // How many seconds he has been resting, or undefined while he dances.
    readonly rested?: number;
}

const run = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);
// The film danced each half twice, and only the drawings that lead out of a half differ.
const [DANCE, SONG, INTO_SONG] = [run(0, 32), run(35, 67), run(32, 35)];
export const ORDER: readonly number[] = [
    ...DANCE,
    ...DANCE.slice(0, 29),
    ...INTO_SONG,
    ...SONG,
    ...SONG.slice(0, 29),
    ...DANCE.slice(29),
];
export const DRAWINGS = 67;

// The film ran at 24, which looks hurried on a page that he shares with the park.
const SPEED = 21;
// He sings from here, and the end of one round leads into the next.
const [SONG_FROM, SONG_TO] = [64, 96];
// He stands on both feet with his hands low here, as he does nowhere else in the dance.
export const REST = 35;
const CUE = ORDER.indexOf(REST);
const STOPS = [CUE, ORDER.lastIndexOf(REST)];

// Quiet parks are conducted a little slower, and busy ones a little faster.
const tempo = (average: number) => Math.min(Math.max(0.82 + average / 200, 0.82), 1.2);

export function createConductor() {
    let at = CUE;
    let rested: number | undefined = 0;

    function dance(step: number, { average, talking, performing }: Direction): Pose {
        const before = at;
        at += step * SPEED * tempo(average);
        if (!performing && STOPS.some((stop) => before <= stop && at >= stop)) {
            rested = 0;
            return { drawing: REST, rested };
        }
        if (talking && before < SONG_TO && before >= SONG_FROM && at >= SONG_TO)
            at -= SONG_TO - SONG_FROM;
        at %= ORDER.length;
        return { drawing: ORDER[Math.floor(at)] ?? REST };
    }

    return {
        // Which of the drawings to show.
        move(step: number, direction: Direction): Pose {
            if (direction.calm) return { drawing: REST, rested: 0 };
            if (rested === undefined) return dance(step, direction);
            if (!direction.performing) {
                rested += step;
                return { drawing: REST, rested };
            }
            rested = undefined;
            at = CUE;
            return dance(step, direction);
        },
    };
}
