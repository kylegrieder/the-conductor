import { describe, expect, it } from 'vitest';

import { LAND_SONGS } from '../page/land-songs';
import { AREAS } from '../page/scene/areas';
import { MAIN_STREET, songsOf } from '../page/songs';
import { createTune, readScore, type Song } from '../page/tune';

const LANDS = [
    'Adventureland',
    'New Orleans Square',
    'Bayou Country',
    'Frontierland',
    "Star Wars: Galaxy's Edge",
    'Fantasyland',
    "Mickey's Toontown",
    'Tomorrowland',
    'Buena Vista Street',
    'Hollywood Land',
    'Avengers Campus',
    'Cars Land',
    'Pixar Pier',
    'Paradise Gardens Park',
    'San Fransokyo Square',
    'Grizzly Peak',
    'Downtown Disney',
];

// The first notes as they were read from each printed source.
const OPENINGS: Readonly<Record<string, string>> = {
    'Aloha Oe': 'E4 A4 C#5 B4 A4 G#4 A4 F#4',
    'Some of These Days': 'B4 A#4 B4 A4 B4 B4 A4 G4',
    "Li'l Liza Jane": 'F#4 D4 D4 E4 D4 F#4 D4 E4',
    'Oh! Susanna': 'G4 A4 B4 D5 D5 E5 D5 B4',
    'Buffalo Gals': 'G4 B4 B4 C5 C5 E5 D5 B4',
    'Mars, the Bringer of War': 'G3 G3 G3 G3 G3 G3 G3 G3',
    'The Sleeping Beauty Waltz': 'C5 B4 C5 A4 B4 C5 A4 B4',
    'The Flying Trapeze': 'G4 G4 C5 D5 E5 F5 E5 E5',
    'Turkey in the Straw': 'B5 A5 G5 G5 A5 G5 D5 B4',
    'The Blue Danube': 'D4 F#4 A4 A4 A5 A5 F#5 F#5',
    'Five Foot Two, Eyes of Blue': 'G4 Bb4 G4 G4 B4 G4 G4 G4',
    "Singin' in the Rain": 'D4 D5 B4 A4 G4 E4 D4 G4',
    'Ride of the Valkyries': 'F#4 B4 F#4 B4 D5 B4 D5 B4',
    'Over the Waves': 'B4 A#4 B4 D5 G5 F#5 G5 A5',
    'Oh, You Beautiful Doll': 'Eb4 F4 Ab4 Bb4 C5 Eb5 C5 Bb4',
    'Sakura Sakura': 'A4 A4 B4 A4 A4 B4 A4 B4',
    'Red River Valley': 'C4 F4 A4 A4 G4 F4 G4 F4',
    'Ja-Da': 'A4 C5 D5 A4 A4 G4 A4 G4',
};

const OURS = "The Conductor's Own Boogie";

const SONGS: readonly Song[] = [
    ...new Set(Object.values(LAND_SONGS).flatMap(({ songs }) => songs)),
];

describe('the songs of the lands', () => {
    it.each(LANDS)('has music for %s', (land) => {
        expect(LAND_SONGS[land]?.songs.length).toBeGreaterThan(0);
    });

    it('has no land it does not know', () => {
        expect(Object.keys(LAND_SONGS).sort()).toEqual([...LANDS].sort());
    });

    it.each(SONGS)('gives $name whole bars, with a chord for each', (song) => {
        const { chords, steps } = readScore(song);
        const written = [...song.melody.matchAll(/\.(\d+)/g)];
        expect(written.reduce((sum, [, length]) => sum + Number(length), 0)).toBe(steps);
        expect(chords.length * song.pulse * song.pulses).toBe(steps - song.pickup);
        expect(song.pickup).toBeLessThan(song.pulse * song.pulses);
    });

    it.each(SONGS)('starts a line of $name on a bar', (song) => {
        const [bar, lines] = [song.pulse * song.pulses, song.melody.trim().split('\n')];
        let at = -song.pickup;
        for (const line of lines) {
            for (const [, length] of line.matchAll(/\.(\d+)/g)) at += Number(length);
            expect(at % bar).toBe(0);
        }
    });

    it.each(SONGS)('sets $name to chords that fit its tune', (song) => {
        const { melody, chords } = readScore(song);
        const span = song.pulse * song.pulses;
        const heard = melody.flatMap(({ at, pitch, steps }) => {
            const chord = chords[Math.floor((at - song.pickup) / span)];
            return chord?.length
                ? [{ steps, fits: chord.some((note) => (note - pitch) % 12 === 0) }]
                : [];
        });
        const total = (notes: typeof heard) => notes.reduce((sum, { steps }) => sum + steps, 0);
        const fit = total(heard.filter(({ fits }) => fits)) / total(heard);
        expect(fit).toBeGreaterThan(0.65);
    });

    it.each(SONGS)('may play $name, which is old enough or our own', ({ name, year }) => {
        if (name === OURS) expect(year).toBe(2026);
        else expect(year).toBeLessThanOrEqual(1930);
    });

    it.each(SONGS.filter(({ name }) => name !== OURS))('opens $name as printed', (song) => {
        const notes = [...song.melody.matchAll(/([A-G][#b]?\d)\./g)].map(([, note]) => note);
        expect(notes.slice(0, 8).join(' ')).toBe(OPENINGS[song.name]);
    });

    it.each(Object.entries(LAND_SONGS))('keeps %s quiet and within hearing', (_, book) => {
        const tune = createTune(book);
        const steps = book.songs.reduce((sum, song) => sum + readScore(song).steps, 0);
        for (let step = 0; step < steps; step += 1)
            for (const { pitch, volume } of tune(step, 30).notes) {
                expect(pitch).toBeGreaterThan(50);
                expect(pitch).toBeLessThan(1800);
                expect(volume).toBeLessThanOrEqual(0.16);
            }
    });

    it.each(SONGS)('keeps $name from G3 to D6, where a small speaker sings', (song) => {
        for (const { pitch } of readScore(song).melody) {
            expect(pitch).toBeGreaterThanOrEqual(55);
            expect(pitch).toBeLessThanOrEqual(86);
        }
    });
});

describe('the songs of a place', () => {
    it('are its own in every land of the map, and the whole park keeps those of Main Street', () => {
        const lands = AREAS.filter(({ tiers, hasCard }) => tiers.includes('lands') && !hasCard);
        const shared = lands.filter(({ name }) => songsOf(name) === MAIN_STREET);
        expect(shared.map(({ name }) => name)).toEqual(['Main Street, U.S.A.']);
        expect(songsOf()).toBe(MAIN_STREET);
    });
});
