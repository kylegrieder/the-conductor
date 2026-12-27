export interface Direction {
    // The average wait in minutes, which sets the tempo.
    readonly average: number;
    readonly watching: boolean;
    readonly talking: boolean;
    readonly raise: number;
    readonly calm: boolean;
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

const FILM_SPEED = 24;
// He sings from here, and the end of one round leads into the next.
const [SONG_FROM, SONG_TO] = [64, 96];
// Smiling with his baton up, for visitors who asked for less motion.
const STILL = SONG[20] ?? 0;

// Quiet parks are conducted a little slower than the film ran, and busy ones a little faster.
const tempo = (average: number) => Math.min(Math.max(0.82 + average / 200, 0.82), 1.2);

export function createConductor() {
    let at = 0;
    return {
        // Which of the drawings to show.
        move(step: number, { average, talking, raise, calm }: Direction): number {
            if (calm) return STILL;
            const before = at;
            // He waits for his cue on the first drawing.
            at = raise < 0.5 ? 0 : at + step * FILM_SPEED * tempo(average);
            if (talking && before < SONG_TO && before >= SONG_FROM && at >= SONG_TO)
                at -= SONG_TO - SONG_FROM;
            at %= ORDER.length;
            return ORDER[Math.floor(at)] ?? STILL;
        },
    };
}
