import type { Random } from './scene/random';

export interface Note {
    readonly pitch: number;
    readonly length: number;
    readonly volume: number;
    readonly shape: 'triangle' | 'square';
    // Seconds after the beat, for a little swing.
    readonly late: number;
}

const BASS = 65.4;
const MIDDLE = 261.6;
const HIGH = 523.2;
const CHORDS = [
    [0, 4, 7, 9],
    [5, 9, 12, 14],
    [7, 11, 14, 17],
    [0, 4, 7, 12],
] as const;
const BUSY = 40;

const raised = (base: number, semitones: number) => base * 2 ** (semitones / 12);

export const beatLength = (average: number): number =>
    0.25 - Math.min(Math.max(average / BUSY, 0), 1) * 0.09;

// A bass line and chords that never change, under a melody that fills in as the waits grow.
export function notesFor(beat: number, average: number, random: Random): readonly Note[] {
    const chord = CHORDS[Math.floor(beat / 16) % CHORDS.length] ?? CHORDS[0];
    const notes: Note[] = [];
    if (beat % 4 === 0) {
        const pitch = raised(BASS, chord[beat % 8 ? 2 : 0]);
        notes.push({ pitch, length: 0.32, volume: 0.16, shape: 'triangle', late: 0 });
    }
    if (beat % 4 === 2) {
        const strum = { length: 0.12, volume: 0.035, shape: 'square', late: 0 } as const;
        notes.push(...chord.slice(0, 3).map((step) => ({ ...strum, pitch: raised(MIDDLE, step) })));
    }
    if (random() < 0.35 + Math.min(average, 60) / 60) {
        const pitch = raised(HIGH, chord[Math.floor(random() * 4)] ?? 0);
        const late = beat % 2 ? 0.03 : 0;
        notes.push({ pitch, length: 0.2, volume: 0.06, shape: 'triangle', late });
    }
    return notes;
}
