export interface Song {
    readonly name: string;
    readonly year: number;
    // The seconds of one step, the shortest note, when nobody is waiting.
    readonly step: number;
    // Steps from one beat of the accompaniment to the next, and beats to a chord.
    readonly pulse: number;
    readonly pulses: number;
    // Steps of melody before the first chord.
    readonly pickup: number;
    // Notes as pitch.steps, with "-" for a rest.
    readonly melody: string;
    // One name for each chord, with "." for none.
    readonly chords: string;
}

export interface Songbook {
    readonly songs: readonly Song[];
    readonly band: 'parlor' | 'brass' | 'banjo' | 'organ' | 'strings';
}

export interface Note {
    readonly pitch: number;
    readonly length: number;
    readonly volume: number;
    readonly shape: OscillatorType;
    // Held like a horn, where the others die away like a string.
    readonly held: boolean;
}

export interface Beat {
    readonly notes: readonly Note[];
    readonly seconds: number;
}

export type Tune = (step: number, average: number) => Beat;

export interface Score {
    readonly steps: number;
    readonly melody: readonly {
        readonly at: number;
        readonly pitch: number;
        readonly steps: number;
    }[];
    readonly chords: readonly (readonly number[])[];
}

const NOTES: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const KINDS: Readonly<Record<string, readonly number[]>> = {
    '': [0, 4, 7],
    m: [0, 3, 7],
    '7': [0, 4, 7, 10],
    dim: [0, 3, 6, 9],
};
const [LOWEST_BASS, LOWEST_STRUM] = [36, 55];
const BUSY = 40;
const FULL_BAND = 20;
const BANDS = {
    parlor: { shape: 'triangle', volume: 0.1, held: false },
    brass: { shape: 'sawtooth', volume: 0.055, held: true },
    banjo: { shape: 'sawtooth', volume: 0.07, held: false },
    organ: { shape: 'square', volume: 0.034, held: true },
    strings: { shape: 'triangle', volume: 0.055, held: true },
} as const;

const semitones = (letter = '', sign = ''): number =>
    (NOTES[letter] ?? NaN) + (sign === '#' ? 1 : sign === 'b' ? -1 : 0);

const hertz = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);

const above = (lowest: number, pitch: number): number =>
    lowest + ((((pitch - lowest) % 12) + 12) % 12);

function readChord(name: string): readonly number[] {
    if (name === '.') return [];
    const [, letter, sign, kind = ''] = /^([A-G])([#b]?)(m|7|dim)?$/.exec(name) ?? [];
    const steps = KINDS[kind];
    if (!letter || !steps) throw new Error(`Not a chord: ${name}`);
    return steps.map((step) => semitones(letter, sign) + step);
}

export function readScore({ melody, chords, pulse, pulses, pickup }: Song): Score {
    let at = 0;
    const notes = melody.split(/\s+/).flatMap((word) => {
        const [, letter, sign, octave, length] =
            /^(?:([A-G])([#b]?)(\d)|-)\.(\d+)$/.exec(word) ?? [];
        if (!length) throw new Error(`Not a note: ${word}`);
        const [start, steps] = [at, Number(length)];
        at += steps;
        if (!letter) return [];
        return [{ at: start, pitch: semitones(letter, sign) + 12 * (Number(octave) + 1), steps }];
    });
    const read = chords.split(/\s+/).map(readChord);
    return { steps: pickup + read.length * pulse * pulses, melody: notes, chords: read };
}

type Part = Omit<Note, 'pitch' | 'length'> & {
    readonly pitch: number;
    readonly steps: number;
    readonly full: boolean;
};

const BASS = { shape: 'triangle', volume: 0.14, held: false, full: false } as const;
const STRUM = { shape: 'square', volume: 0.028, held: false, full: false } as const;

function accompany(song: Song, chords: Score['chords'], step: number): readonly Part[] {
    const since = step - song.pickup;
    if (since < 0 || since % song.pulse) return [];
    const [beat, span] = [since / song.pulse, song.pulses];
    const [index, within] = [Math.floor(beat / span), beat % span];
    const chord = chords[index] ?? [];
    const [root, , fifth] = chord;
    if (root === undefined || fifth === undefined) return [];
    const steps = song.pulse;
    if (within)
        return chord.map((pitch) => ({ ...STRUM, pitch: above(LOWEST_STRUM, pitch), steps }));
    // The same chord twice running has its bass rock between two notes.
    const rocks = index % 2 === 1 && chords[index - 1]?.[0] === root;
    return [{ ...BASS, pitch: above(LOWEST_BASS, rocks ? fifth : root), steps: steps * 1.5 }];
}

function second(pitch: number, chord: readonly number[]): number | undefined {
    const below = chord.map((tone) => above(pitch - 14, tone)).filter((tone) => tone <= pitch - 3);
    return below.length ? Math.max(...below) : undefined;
}

function arrange(song: Song, band: Songbook['band']): readonly (readonly Part[])[] {
    const { steps, melody, chords } = readScore(song);
    const horn = BANDS[band];
    const parts = Array.from({ length: steps }, (_, step) => [...accompany(song, chords, step)]);
    for (const note of melody) {
        const lead = { ...horn, pitch: note.pitch, steps: note.steps, full: false };
        const chord = chords[Math.floor((note.at - song.pickup) / (song.pulse * song.pulses))];
        const under = chord && second(note.pitch, chord);
        const played = parts[note.at];
        played?.push(lead);
        if (under !== undefined)
            played?.push({ ...lead, pitch: under, volume: horn.volume / 2, full: true });
    }
    return parts;
}

// Plays the songs round and round, faster and with more of the band as the waits grow.
export function createTune({ songs, band }: Songbook): Tune {
    const program = songs.flatMap((song) =>
        arrange(song, band).map((parts) => ({ parts, step: song.step })),
    );
    return (step, average) => {
        const now = program[step % program.length];
        if (!now) throw new Error('A songbook needs a song');
        const seconds = now.step * (1 - 0.25 * Math.min(Math.max(average / BUSY, 0), 1));
        const notes = now.parts
            .filter(({ full }) => !full || average >= FULL_BAND)
            .map(({ pitch, steps, volume, shape, held }) => ({
                ...{ volume, shape, held },
                pitch: hertz(pitch),
                length: steps * seconds,
            }));
        return { notes, seconds };
    };
}
