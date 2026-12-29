import type { Song, Songbook } from './tune';

const ALOHA_OE: Song = {
    name: 'Aloha Oe',
    ...{ year: 1878, step: 0.17, pulse: 4, pulses: 2, pickup: 4 },
    melody: `E4.2 A4.2
        C#5.6 B4.2 A4.3 G#4.1 A4.2 F#4.2 E4.8 E4.4 C#5.4
        B4.2 B4.4 A#4.2 B4.2 B4.2 D5.2 C#5.2 B4.8 B4.4 E4.2 A4.2
        C#5.6 B4.2 A4.3 G#4.1 A4.2 F#4.2 E4.8 E4.4 A4.2 G#4.2
        F#4.4 B4.2 A4.2 G#4.2 G#4.2 C#5.2 B4.2 A4.12 -.2 E4.2
        F#4.4 A4.4 D5.6 F#4.2 E4.4 A4.4 C#5.6 A4.2
        G#4.3 F#4.1 G#4.2 A4.2 B4.2 B4.2 D5.2 D5.2 C#5.8 A4.6 E4.2
        F#4.4 A4.4 D5.6 F#4.2 E4.4 A4.4 C#5.6 A4.2
        G#4.6 A4.2 C#5.2 B4.4 G#4.2 A4.12 -.4`,
    chords: `A D A A E7 E7 E7 E7 A D A A D E7 A A
        D D A A E7 E7 A A D D A A E7 E7 A A`,
};

const SOME_OF_THESE_DAYS: Song = {
    name: 'Some of These Days',
    ...{ year: 1910, step: 0.17, pulse: 2, pulses: 4, pickup: 3 },
    melody: `B4.1 A#4.1 B4.1
        A4.10 B4.1 B4.3 A4.2 G4.4 E4.6 B4.2 A#4.2 B4.2
        A4.10 B4.1 B4.3 A4.2 G4.4 E4.6 E4.2 D#4.2 E4.2
        C5.4 C5.6 B4.2 G#4.2 E4.2 B4.4 B4.6 E4.2 F#4.2 G4.2
        B4.4 B4.6 A4.1 A4.1 E5.2 A4.2 D5.10 D5.2 D5.2 B4.2
        G4.4 G4.6 D5.2 D5.2 E5.2 C5.4 C5.6 C5.2 C5.2 C5.2
        B4.4 B4.6 B4.2 B4.2 C5.2 A4.10 E4.2 D#4.2 E4.2
        E5.4 E5.6 E5.2 D#5.2 E5.2 D5.4 B4.6 D5.1 E5.2 D5.1 B4.1 G4.1
        B4.4 B4.4 -.2 B4.1 D5.2 B4.1 A4.2 G4.10 -.6`,
    chords: `B7 B7 Em Em B7 B7 Em Em E7 E7 A7 A7 A7 A7 D7 D7
        G7 G7 C C E7 E7 Am Am C#dim C#dim G G A7 D7 G G`,
};

const LIZA_JANE: Song = {
    name: "Li'l Liza Jane",
    ...{ year: 1916, step: 0.13, pulse: 2, pulses: 2, pickup: 0 },
    melody: `F#4.2 D4.1 D4.1 E4.2 D4.2 F#4.2 D4.2 E4.4 A4.2 A4.4 F#4.2 A4.6 -.2
        F#4.2 D4.1 D4.1 E4.2 D4.2 F#4.2 D4.2 E4.4 D4.2 D4.4 B3.2 D4.6 -.2
        D5.6 A4.2 B4.4 A4.4 A4.2 A4.4 F#4.2 A4.6 -.2
        D5.6 A4.2 B4.4 A4.4 F#4.2 F#4.4 E4.2 D4.6 -.2`,
    chords: `D D D A7 D D D D D D D A7 G G D D
        D D G D D D D D D D G D D A7 D D`,
};

const SUSANNA: Song = {
    name: 'Oh! Susanna',
    ...{ year: 1848, step: 0.13, pulse: 2, pulses: 2, pickup: 2 },
    melody: `G4.1 A4.1
        B4.2 D5.2 D5.2 E5.2 D5.2 B4.2 G4.3 A4.1 B4.2 B4.2 A4.2 G4.2 A4.6 G4.1 A4.1
        B4.2 D5.2 D5.3 E5.1 D5.2 B4.2 G4.3 A4.1 B4.2 B4.2 A4.2 A4.2 G4.6 -.2
        C5.4 C5.4 E5.2 E5.4 E5.2 D5.2 D5.2 B4.2 G4.2 A4.6 G4.1 A4.1
        B4.2 D5.2 D5.2 E5.2 D5.2 B4.2 G4.3 A4.1 B4.2 B4.2 A4.2 A4.2 G4.4 -.4`,
    chords: `G G G G G G D7 D7 G G G G G D7 G G
        C C C C G G D7 D7 G G G G G D7 G G`,
};

const BUFFALO_GALS: Song = {
    name: 'Buffalo Gals',
    ...{ year: 1844, step: 0.13, pulse: 2, pulses: 2, pickup: 2 },
    melody: `G4.2
        B4.2 B4.2 C5.2 C5.2 E5.2 D5.2 B4.4 D5.2 C5.2 A4.4 C5.2 B4.2 G4.3 G4.1
        B4.2 B4.2 C5.2 C5.2 E5.3 D5.1 D5.2 G5.2 F#5.2 D5.2 C5.3 F#4.1 G4.6 -.2
        B4.1 B4.1 B4.2 C5.2 C5.1 C5.1 E5.1 D5.2 B4.1 B4.2 B4.1 B4.1
        D5.1 C5.2 A4.1 A4.2 A4.1 A4.1 C5.1 B4.2 G4.1 G4.4
        B4.1 B4.1 B4.2 C5.2 C5.1 C5.1 E5.1 D5.2 D5.1 D5.2 G5.2
        F#5.2 D5.1 D5.1 C5.2 A4.1 A4.1 G4.4 -.4`,
    chords: `G D7 G G D7 D7 G G G D7 G G D7 D7 G G
        G D7 G G D7 D7 G G G D7 G G D7 D7 G G`,
};

const DRUMS = 'G3.2 G3.2 G3.2 G3.6 G3.6 G3.3 G3.3 G3.6';

const MARS: Song = {
    name: 'Mars, the Bringer of War',
    ...{ year: 1921, step: 0.06, pulse: 6, pulses: 5, pickup: 0 },
    melody: `${DRUMS} ${DRUMS}
        G3.48 D4.12 Db4.48 -.12 ${DRUMS}
        G3.48 D4.12 Db4.18 Ab4.12 G4.18 D5.12 Db5.18 Ab5.12 G5.18 D6.12 Db6.66 -.24`,
    chords: '. . Gm Gm Gdim Gdim . Gm Gm Db Gm Db Gm Gdim Gdim Gdim',
};

const SLEEPING_BEAUTY: Song = {
    name: 'The Sleeping Beauty Waltz',
    ...{ year: 1890, step: 0.34, pulse: 1, pulses: 3, pickup: 0 },
    melody: `C5.3 B4.3 C5.2 A4.1 B4.1 C5.1 A4.1 B4.2 D5.1 E5.2 C#5.1 D5.6
        G5.3 F#5.3 F5.2 D5.1 F5.1 E5.1 D5.1 A5.2 G5.1 F5.2 E5.1 E5.1 D5.1 C#5.1 D5.1 A4.1 B4.1`,
    chords: 'C G F F G A7 G7 G7 C D7 G7 G7 F G7 G7 G7',
};

const TRAPEZE: Song = {
    name: 'The Flying Trapeze',
    ...{ year: 1867, step: 0.33, pulse: 1, pulses: 3, pickup: 1 },
    melody: `G4.1
        G4.1 C5.1 D5.1 E5.1 F5.1 E5.1 E5.1 D5.1 A4.1 D5.2 G4.1
        G4.1 B4.1 C5.1 D5.1 E5.1 D5.1 D5.1 C5.1 E4.1 G4.2 G4.1
        G4.1 C5.1 D5.1 E5.1 F5.1 E5.1 E5.1 D5.1 A4.1 D5.2 C5.1
        B4.1 A#4.1 B4.1 E5.1 E5.1 D5.1 C5.4 -.1 C5.1
        C5.1 D5.1 C5.1 B4.1 C5.1 B4.1 A4.1 E4.1 E4.1 E4.2 C5.1
        C5.1 D5.1 C5.1 B4.1 C5.1 B4.1 A4.4 -.1 B4.1
        C5.1 D5.1 C5.1 B4.1 C5.1 B4.1 A4.1 E4.1 E4.1 E5.2 D5.1
        C5.1 D5.1 C5.1 B4.1 C5.1 B4.1 A4.3 G4.2 F4.1`,
    chords: `C C Dm Dm G7 G7 C C C C Dm Dm G7 G7 C C
        Am E7 Am Am Am E7 Am Am Am E7 Am Am Am E7 Am G7`,
};

const TURKEY: Song = {
    name: 'Turkey in the Straw',
    ...{ year: 1834, step: 0.12, pulse: 2, pulses: 2, pickup: 2 },
    melody: `B5.1 A5.1
        G5.2 G5.1 A5.1 G5.1 D5.1 B4.1 C5.1 D5.1 E5.1 D5.1 B4.1 D5.2 G5.1 A5.1
        B5.2 B5.2 B5.1 A5.1 G5.1 A5.1 B5.2 A5.2 A5.2 B5.1 A5.1
        G5.2 G5.1 A5.1 G5.1 D5.1 B4.1 C5.1 D5.1 E5.1 D5.1 B4.1 D5.2 G5.1 A5.1
        B5.2 D6.2 D6.1 B5.1 G5.1 A5.1 B5.1 G5.1 A5.1 F#5.1 G5.2 -.2
        B4.1 D5.2 B4.1 D5.2 D5.2 B4.1 D5.2 B4.1 D5.2 D5.2
        C5.1 E5.2 C5.1 E5.2 E5.2 C5.1 E5.2 C5.1 E5.2 E5.2
        G5.2 G5.2 D5.2 D5.2 B4.2 B4.2 A4.2 G4.1 A4.1
        B4.1 D5.2 E5.1 D5.1 B4.1 G4.1 A4.1 B4.2 A4.2 G4.2 -.2`,
    chords: `G G G G G G D7 D7 G G G G G G D7 G
        G G G G C C C C G G G D7 G G D7 G`,
};

const BLUE_DANUBE: Song = {
    name: 'The Blue Danube',
    ...{ year: 1867, step: 0.33, pulse: 1, pulses: 3, pickup: 0 },
    melody: `D4.1 F#4.1 A4.1 A4.2 A5.1 A5.2 F#5.1 F#5.2 D4.1
        D4.1 F#4.1 A4.1 A4.2 A5.1 A5.2 G5.1 G5.2 C#4.1
        C#4.1 E4.1 B4.1 B4.2 B5.1 B5.2 G5.1 G5.2 C#4.1
        C#4.1 E4.1 B4.1 B4.2 B5.1 B5.2 F#5.1 F#5.2 D4.1
        D4.1 F#4.1 A4.1 D5.2 D6.1 D6.2 A5.1 A5.2 D4.1
        D4.1 F#4.1 A4.1 D5.2 D6.1 D6.2 B5.1 B5.2 E4.1
        E4.1 G4.1 B4.1 B4.4 G#4.1 A4.1 F#5.4 D5.1 F#4.1
        F#4.2 E4.1 B4.2 A4.1 D4.2 -.1`,
    chords: `D D D D D A7 A7 A7 A7 A7 A7 A7 A7 D D D
        D D D D D Em Em Em Em Em D D D A7 A7 D`,
};

const FIVE_FOOT_TWO: Song = {
    name: 'Five Foot Two, Eyes of Blue',
    ...{ year: 1925, step: 0.16, pulse: 2, pulses: 4, pickup: 0 },
    melody: `G4.2 Bb4.2 G4.2 -.2 G4.2 B4.2 G4.2 -.1 G4.1 G4.2 C5.2 G4.2 C5.2 G4.2 C5.2 G4.2 C5.2
        Eb5.2 C5.2 Eb5.2 C5.2 Bb4.4 C5.4 G4.8 -.8
        G4.2 Bb4.2 G4.2 -.2 G4.2 B4.2 G4.2 -.2 G4.2 C5.2 G4.2 C5.2 G4.2 C5.2 G4.2 C5.2
        Eb5.2 C5.2 Eb5.2 C5.2 Bb4.4 G4.4 Eb4.10 G4.2 F#4.2 G4.2
        D5.2 Eb5.2 D5.2 -.1 G4.1 D5.2 Eb5.2 D5.2 -.2 D5.2 C5.2 D5.2 C5.10
        C5.2 D5.2 C5.2 -.1 F4.1 C5.2 D5.2 C5.2 -.2 D5.2 F5.2 D5.2 Bb4.2 Ab4.1 G4.2 F4.3 F#4.2
        G4.2 Bb4.2 G4.2 -.2 G4.2 B4.2 G4.2 -.2 G4.2 C5.2 G4.2 C5.2 G4.2 C5.2 G4.2 C5.2
        Eb5.2 C5.2 Eb5.2 C5.2 Bb4.4 C5.4 Eb5.10 -.6`,
    chords: `Eb G7 C7 C7 F7 Bb7 Eb Bb7 Eb G7 C7 C7 F7 Bb7 Eb Eb
        G7 G7 C7 C7 F7 F7 Bb7 Bb7 Eb G7 C7 C7 F7 Bb7 Eb Eb`,
};

const SINGIN_IN_THE_RAIN: Song = {
    name: "Singin' in the Rain",
    ...{ year: 1929, step: 0.085, pulse: 4, pulses: 4, pickup: 4 },
    melody: `D4.4
        D5.11 B4.1 A4.3 G4.1 E4.12 D4.4 G4.11 G4.1 A4.3 B4.1 D5.12 D4.3 E4.1
        G4.11 A4.1 B4.4 D5.8 B4.4 D5.4 D5.11 B4.1 A4.4 E4.12 D4.4
        D5.11 B4.1 A4.4 E4.12 D4.4 D5.8 B4.6 A4.2 E4.12 D4.4
        D5.11 B4.1 E4.4 F#4.11 B4.1 E4.4 G4.11 E4.1 G4.4 E4.12 D4.3 E4.1
        G4.11 A4.1 B4.4 D5.12 D4.3 E4.1 G4.11 A4.1 B4.4 D5.12 D4.4
        G4.11 A4.1 B4.4 D5.8 B4.4 D5.4 D5.11 B4.1 A4.4 E4.12 D4.4
        D5.8 B4.6 A4.2 E4.12 D4.2 D4.2 D5.11 B4.1 A4.4 E4.12 D4.4
        D5.2 D5.10 D4.4 F#4.2 F#4.4 B4.6 D4.4 G4.28 -.4`,
    chords: `G Em G G G G D7 Am D7 Am D7 Am D7 D7 G Em
        G G G G G G D7 Am D7 Am D7 Am D7 D7 G G`,
};

const VALKYRIES: Song = {
    name: 'Ride of the Valkyries',
    ...{ year: 1870, step: 0.105, pulse: 2, pulses: 3, pickup: 2 },
    melody: `F#4.2
        B4.3 F#4.1 B4.2 D5.6 B4.6 D5.3 B4.1 D5.2 F#5.6 D5.6
        F#5.3 D5.1 F#5.2 A5.6 A4.6 D5.3 A4.1 D5.2 F#5.10 A4.2
        D5.3 A4.1 D5.2 F#5.6 D5.6 F#5.3 D5.1 F#5.2 A5.6 F#5.6
        A5.3 F#5.1 A5.2 C#6.6 C#5.6 F#5.3 C#5.1 F#5.2 A#5.10 F#4.2
        G4.3 E4.1 G4.2 B4.6 -.4 F#5.2 G5.3 E5.1 G5.2 B5.6 -.4 F#5.2
        G5.3 E5.1 G5.2 C6.6 F#5.6 D5.3 F#5.1 B5.2 D6.6 -.6`,
    chords: `Bm Bm Bm Bm Bm Bm D D D D D D D D D D D D F#m F#m F#m F# F# F#
        Em Em Bm Em Em Bm Em C F#7 Bm Bm Bm`,
};

const BOOGIE: Song = {
    name: "The Conductor's Own Boogie",
    ...{ year: 2026, step: 0.13, pulse: 3, pulses: 2, pickup: 0 },
    melody: `E5.3 G5.2 E5.1 C5.3 A4.2 C5.1 -.3 G4.2 A4.1 C5.6
        E5.3 G5.2 E5.1 C5.3 D5.2 C5.1 Bb4.6 G4.3 -.3
        A4.3 C5.2 A4.1 F5.3 Eb5.2 C5.1 -.3 A4.2 C5.1 F5.6
        E5.3 G5.2 E5.1 C5.3 A4.2 G4.1 -.3 E4.2 G4.1 Bb4.3 -.3
        B4.3 D5.2 B4.1 G5.3 F5.2 D5.1 A4.3 C5.2 A4.1 F5.3 Eb5.2 C5.1
        G4.2 A4.1 C5.3 E5.2 D5.1 C5.3 C5.3 -.3 D5.2 B4.1 G4.3`,
    chords: 'C C C C C C C7 C7 F7 F7 F7 F7 C C C7 C7 G7 G7 F7 F7 C C C G7',
};

const OVER_THE_WAVES: Song = {
    name: 'Over the Waves',
    ...{ year: 1888, step: 0.33, pulse: 1, pulses: 3, pickup: 0 },
    melody: `B4.3 A#4.1 B4.1 D5.1 G5.4 F#5.1 G5.1 A5.1 G5.1 F#5.1 G5.1 B4.1 D5.1 F#5.4 -.2
        C5.3 B4.1 C5.1 D5.1 F#5.4 E#5.1 F#5.1 G5.1 F#5.1 E#5.1 F#5.1 C5.1 F#5.1 B4.4 -.2
        B4.3 A#4.1 B4.1 D5.1 G5.4 F#5.1 G5.1 A5.1 G5.1 F#5.1 G5.1 B4.1 E5.1 E5.4 -.2
        E5.3 A4.1 C5.1 E5.1 D5.4 C5.1 B4.1 A4.1 G4.1 F#4.1 E4.1 F#4.1 A4.1 G4.4 -.2`,
    chords: `G G G G G G D7 D7 D7 D7 D7 D7 D7 D7 G G
        G G G G G G C C Am Am G G D7 D7 G G`,
};

const BEAUTIFUL_DOLL: Song = {
    name: 'Oh, You Beautiful Doll',
    ...{ year: 1911, step: 0.18, pulse: 2, pulses: 2, pickup: 0 },
    melody: `Eb4.6 F4.2 Ab4.1 Bb4.1 C5.1 Eb5.3 C5.2 Bb4.2 Bb4.2 Bb4.1 Ab4.1 F4.1 Bb4.7 -.2
        G4.5 F#4.1 G4.1 Ab4.1 Bb4.2 G4.2 F4.2 Eb4.2 Ab4.5 G4.1 Ab4.1 Bb4.1 C5.2 Ab4.2 F4.2 E4.2
        Eb4.6 F4.2 Ab4.1 Bb4.1 C5.1 Eb5.3 C5.2 Bb4.2 Bb4.2 Bb4.1 Ab4.1 F4.1 Bb4.7 Ab4.1 Bb4.1
        C5.2 B4.1 C5.2 Bb4.1 Ab4.1 Bb4.1 C5.2 B4.1 C5.3 Ab4.2
        B4.2 A#4.1 B4.2 A#4.1 G#4.1 A#4.1 B4.2 A#4.1 B4.3 -.2
        C5.4 C5.4 C5.4 C5.4 C5.1 C5.2 Eb5.2 C5.1 Bb4.2 Ab4.6 -.2`,
    chords: `Ab Ab Ab F7 Bb7 Bb7 Bb7 Bb7 Eb7 Eb7 Eb7 Eb7 Ab Ab Ab Fm
        Ab Ab Ab F7 Bb7 Bb7 Bb7 Bb7 Ab Ab Ab Ab E E E E Ab C7 Fm Ab Bb7 Eb7 Ab Ab`,
};

const SAKURA: Song = {
    name: 'Sakura Sakura',
    ...{ year: 1888, step: 0.33, pulse: 4, pulses: 2, pickup: 0 },
    melody: `A4.2 A4.2 B4.4 A4.2 A4.2 B4.4 A4.2 B4.2 C5.2 B4.2 A4.2 B4.1 A4.1 F4.4
        E4.2 C4.2 E4.2 F4.2 E4.2 E4.1 C4.1 B3.4 A4.2 B4.2 C5.2 B4.2 A4.2 B4.1 A4.1 F4.4
        E4.2 C4.2 E4.2 F4.2 E4.2 E4.1 C4.1 B3.4 A4.2 A4.2 B4.4 A4.2 A4.2 B4.4
        -.2 E4.2 F4.4 B4.1 A4.1 F4.2 E4.4`,
    chords: 'Am Am Am F Am Em Am F Am Em Am Am F Em',
};

const VALLEY = `A4.2 A4.1 G4.1 F4.2 G4.1 F4.1 D4.1 F4.4 -.1 C4.1 F4.1
        A4.2 A4.1 A4.1 C5.2 Bb4.1 A4.1 G4.6 C4.1 F4.1
        A4.2 A4.1 G4.1 F4.2 G4.1 A4.1 C5.1 Bb4.3 -.2 D4.1 D4.1
        C4.2 F4.1 G4.1 A4.2 G4.1 G4.1`;

const RED_RIVER_VALLEY: Song = {
    name: 'Red River Valley',
    ...{ year: 1927, step: 0.26, pulse: 2, pulses: 4, pickup: 2 },
    melody: `C4.1 F4.1
        ${VALLEY} F4.5 -.1 C4.1 F4.1
        ${VALLEY} F4.5 -.3`,
    chords: 'F Bb F C7 F Bb C7 F F Bb F C7 F Bb C7 F',
};

const JA_DA: Song = {
    name: 'Ja-Da',
    ...{ year: 1918, step: 0.11, pulse: 4, pulses: 2, pickup: 0 },
    melody: `A4.2 C5.10 -.4 D5.2 A4.10 -.4
        A4.3 G4.1 A4.3 G4.1 C5.2 A4.6 F4.12 -.4
        A4.2 C5.10 -.4 D5.2 A4.10 -.4
        A4.3 G4.1 A4.3 G4.1 A4.2 Ab4.6 G4.12 -.4
        C5.3 C5.1 C5.3 C5.1 B4.3 B4.1 B4.3 B4.1 Bb4.2 A4.2 Bb4.2 G4.6 -.4
        C5.4 C5.4 B4.3 B4.1 B4.3 B4.1 Bb4.2 A4.2 Bb4.2 G4.4 F4.2 G4.4
        A4.2 C5.10 -.4 D5.2 A4.10 -.4
        A4.3 G4.1 A4.3 G4.1 C5.2 A4.6 F4.12 -.4`,
    chords: `F F D7 D7 G7 C7 F C7 F F D7 D7 G7 G7 C7 C7
        F Fdim C7 C7 F Fdim C7 C7 F F D7 D7 G7 C7 F F`,
};

// Keyed by the names in scene/areas.ts, for whichever land the camera is nearest.
export const LAND_SONGS: Readonly<Record<string, Songbook>> = {
    Adventureland: { songs: [ALOHA_OE], band: 'strings' },
    'New Orleans Square': { songs: [SOME_OF_THESE_DAYS], band: 'brass' },
    'Bayou Country': { songs: [LIZA_JANE], band: 'banjo' },
    Frontierland: { songs: [SUSANNA, BUFFALO_GALS], band: 'banjo' },
    "Star Wars: Galaxy's Edge": { songs: [MARS], band: 'brass' },
    Fantasyland: { songs: [SLEEPING_BEAUTY, TRAPEZE], band: 'organ' },
    "Mickey's Toontown": { songs: [TURKEY], band: 'parlor' },
    Tomorrowland: { songs: [BLUE_DANUBE], band: 'strings' },
    'Buena Vista Street': { songs: [FIVE_FOOT_TWO], band: 'parlor' },
    'Hollywood Land': { songs: [SINGIN_IN_THE_RAIN], band: 'strings' },
    'Avengers Campus': { songs: [VALKYRIES], band: 'brass' },
    'Cars Land': { songs: [BOOGIE], band: 'parlor' },
    'Pixar Pier': { songs: [OVER_THE_WAVES], band: 'organ' },
    'Paradise Gardens Park': { songs: [BEAUTIFUL_DOLL, TRAPEZE], band: 'organ' },
    'San Fransokyo Square': { songs: [SAKURA], band: 'parlor' },
    'Grizzly Peak': { songs: [RED_RIVER_VALLEY], band: 'parlor' },
    'Downtown Disney': { songs: [JA_DA], band: 'brass' },
};
