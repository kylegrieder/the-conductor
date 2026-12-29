import { LAND_SONGS } from './land-songs';
import type { Song, Songbook } from './tune';

export { createTune } from './tune';

const SUMMER: Song = {
    name: 'In the Good Old Summer Time',
    ...{ year: 1902, step: 0.2, pulse: 2, pulses: 3, pickup: 2 },
    melody: `F4.1 G4.1
        F4.2 D4.4 F4.4 Bb4.2 D5.6 D5.2 C5.2 Bb4.2 Bb4.2 C5.4 Bb4.4 G4.2 F4.6 F4.2 -.4
        D4.4 F4.2 Bb4.4 C5.2 D5.4 C5.2 Bb4.6 C5.4 D5.2 C5.4 D5.2 C5.6 C5.2 -.2 F4.2
        D4.4 F4.2 Bb4.4 C5.2 D5.4 C5.2 Bb4.4 Bb4.2 Bb4.4 C5.2 Bb4.2 G4.2 Bb4.2 F4.6 F4.2 -.2 F4.2
        D4.4 F4.2 Bb4.4 C5.2 D5.4 C5.2 Bb4.4 F4.2 G4.2 Bb4.4 Bb4.4 C5.2 Bb4.6 Bb4.2 -.4`,
    chords: `Bb Bb Bb Bb Eb Eb Bb Bb Bb Bb Bb Bb C7 C7 F7 F7
        Bb Bb Bb Bb7 Eb Eb Bb Bb Bb Bb Bb Bb C7 F7 Bb Bb`,
};

const APPLE_TREE: Song = {
    name: 'In the Shade of the Old Apple Tree',
    ...{ year: 1905, step: 0.22, pulse: 2, pulses: 3, pickup: 2 },
    melody: `B4.1 C5.1
        D5.2 C#5.2 D5.2 E5.2 D5.2 G4.2 B4.6 B4.2 -.2 G4.1 A4.1
        B4.2 A#4.2 B4.2 C5.2 B4.2 D4.2 G4.6 G4.2 -.2 G4.1 G4.1
        F#4.2 G4.2 G#4.2 A4.4 F#4.1 D4.1 G4.2 A4.2 A#4.2 B4.4 B4.1 C5.1
        C#5.2 B4.2 A4.2 E5.2 B4.2 C#5.2 D5.6 D5.2 -.2 B4.1 C5.1
        D5.2 C#5.2 D5.2 E5.2 D5.2 G4.2 B4.6 B4.2 -.2 G4.1 A4.1
        B4.2 A#4.2 B4.2 C5.2 B4.2 D4.2 G4.6 G4.2 -.2 G4.1 G4.1
        F#4.2 G4.2 G#4.2 A4.4 B4.1 C5.1 D5.2 C#5.2 D5.2 E5.4 G4.1 A4.1
        B4.2 D5.2 B4.2 A4.4 G4.1 A4.1 G4.6 G4.2 -.4`,
    chords: `G G G G G D7 G G D7 D7 G G A7 A7 D7 D7
        G G G G G D7 G G D7 D7 G C G D7 G G`,
};

const SIDEWALKS: Song = {
    name: 'The Sidewalks of New York',
    ...{ year: 1894, step: 0.2, pulse: 2, pulses: 3, pickup: 0 },
    melody: `D5.6 B4.6 A4.6 G4.6 A4.4 G4.2 E4.4 F#4.2 G4.6 G4.2 -.2 G4.2
        G4.4 G4.2 A4.2 G4.2 E4.2 D4.2 G4.4 C5.4 B4.2 B4.2 A4.4 A4.4 E4.2 A4.6 A4.4 -.2
        B4.4 D5.2 A4.4 B4.2 G4.2 B4.4 B4.6 G4.4 G4.2 A4.2 G4.2 E4.2 G4.6 G4.4 -.2
        G4.4 G4.2 A4.2 G4.2 E4.2 D4.2 G4.4 C5.4 B4.2 B4.2 A4.4 E4.4 F#4.2 G4.6 -.6`,
    chords: `G G D7 G C D7 G G7 C C G E7 A7 A7 D7 D7
        G D7 G G C C G G7 C C G E7 A7 D7 G G`,
};

const ST_LOUIS: Song = {
    name: 'Meet Me in St. Louis, Louis',
    ...{ year: 1904, step: 0.19, pulse: 2, pulses: 3, pickup: 0 },
    melody: `C4.4 D4.2 E4.4 F4.2 G4.4 E5.2 C5.2 G4.4 A4.4 C5.2 B4.4 A4.2 G4.6 G4.2 -.4
        C4.4 D4.2 E4.4 F4.2 G4.4 E5.2 C5.2 G4.4 A4.4 D5.2 D5.4 E5.2 D5.6 D5.2 D5.2 D#5.2
        E5.4 D5.2 C5.4 B4.2 E5.2 A4.4 A4.2 G#4.2 A4.2 D5.4 C5.2 B4.4 A4.2 D5.2 G4.4 F4.2 E4.2 D4.2
        C4.4 D4.2 E4.4 F4.2 G4.4 E5.2 C5.2 G4.4 A4.4 C5.2 D5.4 G4.2 C5.6 C5.2 -.4`,
    chords: `C C C C F F C C C C C C D7 D7 G7 G7
        E7 Am Am Am D7 D7 G7 G7 C C C C D7 G7 C C`,
};

const HOT_TIME: Song = {
    name: 'A Hot Time in the Old Town',
    ...{ year: 1896, step: 0.075, pulse: 4, pulses: 2, pickup: 0 },
    melody: `B4.8 B4.8 B4.12 A#4.3 B4.1 C5.4 B4.4 A#4.4 B4.4 G4.12 -.4
        D5.8 D5.8 D5.12 C#5.3 D5.1 E5.4 D5.4 C#5.4 D5.4 B4.4 D4.4 E4.4 G4.4
        B4.8 B4.8 B4.12 A#4.3 B4.1 C5.4 B4.4 A#4.4 B4.4 G4.4 G4.4 F#4.4 G4.4
        B4.4 A4.8 D4.2 D4.2 B4.4 A4.8 D4.4 G4.16 G4.4 -.12`,
    chords: `G G G G G G G G G G G G G G G G
        G G G G G G G G D7 D7 D7 D7 G G G .`,
};

// The first two strains, from the public domain score at mutopiaproject.org.
const MAPLE_LEAF: Song = {
    name: 'Maple Leaf Rag',
    ...{ year: 1899, step: 0.165, pulse: 2, pulses: 2, pickup: 0 },
    melody: `-.1 Ab4.1 Eb5.1 Ab4.1 C5.1 Eb5.2 G4.1 Eb5.1 G4.1 Bb4.1 Eb5.5 -.1 Ab4.1 Eb5.1 Ab4.1 C5.1
        Eb5.2 G4.1 Eb5.1 G4.1 Bb4.1 Eb5.3 -.1 Eb5.1 -.1 Ab4.1 B4.1 E5.1 -.1 Eb5.1 -.1 Eb5.1 -.1
        Ab4.1 B4.1 E5.1 -.1 Eb5.1 -.2 Ab1.1 Ab2.1 B2.1 Ab3.1 Ab2.1 Ab3.1 B3.1 Ab4.1 -.1 Ab4.1
        B4.1 Ab5.1 -.1 Ab5.1 B5.1 Ab6.1 Ab6.2 Ab6.2 Ab6.2 Ab6.1 Ab6.2 Eb6.1 F6.1 C6.1 Eb6.1 F6.2
        Ab5.2 Bb5.1 B5.1 Ab5.1 Bb5.1 C6.2 Ab5.1 C6.1 Ab5.1 Bb5.2 Ab5.2 -.1 Ab5.3 Ab5.2 Ab5.2
        Ab5.1 Ab5.2 Eb5.1 F5.1 C5.1 Eb5.1 F5.2 Ab4.2 Bb4.1 B4.1 Ab4.1 Bb4.1 C5.2 Ab4.1 C5.1
        Ab4.1 Bb4.2 Ab4.2 -.3 G5.1 Eb6.1 G5.1 Bb5.1 D6.2 G5.1 C#6.1 G5.1 Bb5.1 C6.2 Eb5.1 Bb5.1
        Eb5.1 -.1 C5.1 Ab5.1 C5.1 Eb5.1 F5.2 C5.1 Ab5.1 C5.1 Eb5.1 F5.2 C5.1 F5.2 -.1 Eb5.1 G5.1
        Bb4.1 C#5.1 F5.2 Eb5.1 G5.1 Bb4.1 C#5.1 F5.2 C#5.1 F5.2 -.1 C5.1 Ab5.1 C5.1 Eb5.1 F5.2
        C5.1 Ab5.1 C5.1 Eb5.1 F5.2 C5.1 F5.2 -.1 G5.1 Eb6.1 G5.1 Bb5.1 D6.2 G5.1 C#6.1 G5.1
        Bb5.1 C6.2 Eb5.1 Bb5.1 Eb5.1 -.1 C5.1 Ab5.1 C5.1 Eb5.1 F5.2 C5.1 Ab5.2 Ab5.2 G5.2 F#5.2
        -.1 F4.1 A4.1 C5.1 F5.1 C5.1 A4.1 F4.1 -.1 F4.1 Bb4.1 C#5.1 F5.2 C#5.2 C5.2 -.1 C5.1 -.1
        Bb4.2 Eb4.1 Ab4.2 Eb5.2 Eb5.2 Eb5.2`,
    chords: `Ab Ab Eb7 Eb7 Ab Ab Eb7 Eb7 E Eb E Eb . . . .
        Bdim Bdim Ab Ab E Ab Eb7 Ab Bdim Bdim Ab Ab E Ab Eb7 Ab
        Eb7 Eb7 Eb7 Eb7 Ab Ab Ab Ab Eb7 Eb7 Eb7 Eb7 Ab Ab Ab Ab
        Eb7 Eb7 Eb7 Eb7 Ab Ab Ab . F7 F7 Bbm Bbm Bb7 Eb7 Ab Ab`,
};

// Five of the old songs that Main Street has played since 2012.
export const MAIN_STREET: Songbook = {
    band: 'parlor',
    songs: [MAPLE_LEAF, SUMMER, HOT_TIME, SIDEWALKS, ST_LOUIS],
};

// Both are on the record that the Disneyland Band made in 1956.
export const MAIN_STREET_1955: Songbook = { band: 'brass', songs: [SUMMER, APPLE_TREE] };

// Main Street and the resort as a whole play what the park is best known for.
export const songsOf = (place?: string): Songbook =>
    (place === undefined ? undefined : LAND_SONGS[place]) ?? MAIN_STREET;
