import { describe, expect, it } from 'vitest';

import { musicAt, noisesAt, type Ear } from '../page/listening';
import { NOISES } from '../page/noises';
import { RIDES } from '../shared/rides';

const ear = (x: number, z: number, distance = 20, turn = 0): Ear => ({ x, z, distance, turn });
const INCREDICOASTER = RIDES.find(({ name }) => name === 'Incredicoaster')?.id ?? '';
const RIDE_SPOTS = [{ id: INCREDICOASTER, x: -20, z: 50 }];

const park = (kind: 'open' | 'down', crowd = 0.8) => ({
    rides: [{ id: INCREDICOASTER, kind }],
    crowds: { dl: crowd, dca: crowd },
    downtown: crowd,
    openShare: crowd > 0 ? 1 : 0,
});
const heard = (at: Ear, now = park('open')) => noisesAt(at, now, RIDE_SPOTS);
const loudness = (at: Ear, recording: string, now = park('open')) =>
    heard(at, now).find((noise) => noise.recording === recording)?.loudness ?? 0;

const mixAt = (at: Ear) => new Map(musicAt(at).map(({ place, loudness }) => [place, loudness]));

describe('the music around the camera', () => {
    it('is that of the land below, seen from close by', () => {
        expect([...mixAt(ear(0, -51)).keys()]).toEqual(['Fantasyland']);
        expect([...mixAt(ear(1, 41)).keys()]).toEqual(['Cars Land']);
    });

    it('is that of the whole park from far away, and out by the hotels and the parking', () => {
        for (const at of [ear(0, -51, 110), ear(-74, 2), ear(80, 60)])
            expect([...mixAt(at)]).toEqual([[undefined, 1]]);
    });

    it('fades to nothing as the camera leaves for the farthest view', () => {
        const loudnessAt = (distance: number) => mixAt(ear(0, -51, distance)).get(undefined) ?? 0;
        expect(loudnessAt(158)).toBeLessThan(loudnessAt(110));
        expect(loudnessAt(200)).toBeLessThan(loudnessAt(158));
        expect(musicAt(ear(0, -51, 240))).toEqual([]);
        expect(heard(ear(0, -51, 240))).toEqual([]);
    });

    it('is that of the whole park on Main Street, which must never play against itself', () => {
        expect([...mixAt(ear(-0.5, -17))]).toEqual([[undefined, 1]]);
        expect([...mixAt(ear(-0.5, -17, 55))]).toEqual([[undefined, 1]]);
    });

    it('is a mix of two lands on the way from one to the other', () => {
        const between = mixAt(ear(-16, -27.2));
        expect(between.get('Adventureland')).toBeGreaterThan(0.5);
        expect(between.get('New Orleans Square')).toBeGreaterThan(0.5);
    });

    it('is never more than two lands and the whole park at once', () => {
        for (let x = -60; x <= 40; x++)
            for (let z = -75; z <= 60; z++) {
                const mix = musicAt(ear(x, z, 50));
                expect(mix.length).toBeLessThanOrEqual(3);
                expect(mix.every(({ loudness }) => loudness > 0)).toBe(true);
            }
    });

    it('never jumps while the camera moves, and is always about as loud', () => {
        const steps = Array.from({ length: 400 }, (_, i) => i / 400);
        const ways = [
            (t: number) => ear(-40 + t * 70, -30, 15),
            (t: number) => ear(-5, -75 + t * 130, 15),
            (t: number) => ear(0, -51, 20 + t * 85),
        ];
        for (const way of ways) {
            let before = mixAt(way(0));
            for (const t of steps) {
                const mix = mixAt(way(t));
                const power = [...mix.values()].reduce((sum, each) => sum + each ** 2, 0);
                expect(power).toBeCloseTo(1, 5);
                for (const place of new Set([...mix.keys(), ...before.keys()]))
                    expect(
                        Math.abs((mix.get(place) ?? 0) ** 2 - (before.get(place) ?? 0) ** 2),
                    ).toBeLessThan(0.2);
                before = mix;
            }
        }
    });
});

describe('the noise of the park', () => {
    it('grows as the camera comes closer', () => {
        expect(loudness(ear(-20, 50, 12), 'crowd')).toBeGreaterThan(
            loudness(ear(-20, 50, 35), 'crowd'),
        );
        expect(heard(ear(-20, 50, 120))).toEqual([]);
    });

    it('has fewer voices in an emptier park, and none once it has closed', () => {
        const near = ear(-0.5, -17, 12);
        expect(loudness(near, 'crowd', park('open', 0.2))).toBeLessThan(loudness(near, 'crowd'));
        expect(heard(near, park('down', 0))).toEqual([]);
    });

    it('hears how busy each park is, and Downtown Disney after both have closed', () => {
        const night = { rides: [], crowds: { dl: 0.9, dca: 0 }, downtown: 0.3, openShare: 0.5 };
        const crowd = (x: number, z: number) => loudness(ear(x, z, 12), 'crowd', night);
        expect(crowd(0, -51)).toBeCloseTo(0.9);
        expect(crowd(1, 41)).toBe(0);
        expect(crowd(-33, -2)).toBeCloseTo(0.3);
    });

    it('has no crowd where nobody walks', () => {
        expect(loudness(ear(80, 60, 12), 'crowd')).toBe(0);
    });

    it('has a coaster only beside it, and only while it runs', () => {
        expect(loudness(ear(-20, 48), 'coaster')).toBeGreaterThan(0.1);
        expect(loudness(ear(15, -33), 'coaster')).toBe(0);
        expect(loudness(ear(-20, 48), 'coaster', park('down'))).toBe(0);
    });

    it('comes from the side that it is seen on', () => {
        const pan = (turn: number) =>
            heard(ear(-26, 50, 20, turn)).find(({ recording }) => recording === 'coaster')?.pan;
        expect(pan(0)).toBeGreaterThan(0.2);
        expect(pan(Math.PI)).toBeLessThan(-0.2);
    });

    it('never plays more than a few things at once', () => {
        for (let x = -60; x <= 30; x += 6)
            for (let z = -70; z <= 60; z += 6)
                expect(heard(ear(x, z, 10)).length).toBeLessThanOrEqual(5);
    });

    it('names only rides that the park has', () => {
        const known = new Set(RIDES.map(({ id }) => id));
        for (const { ride } of NOISES) if (ride) expect(known).toContain(ride);
    });
});
