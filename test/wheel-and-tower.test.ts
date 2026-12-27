import { describe, expect, it } from 'vitest';

import { addIncredicoaster, DISC } from '../page/scene/incredicoaster';
import { EVERY, guardiansRuns, LANES, liftAt, OPENING } from '../page/scene/guardians-ride';
import { SLOT } from '../page/scene/guardians-tower';
import { inLoop, LOOP, pierCoasters } from '../page/scene/pier-coaster';
import { addWheelFaces } from '../page/scene/wheel-faces';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';
import { flickering, partsOf } from './parts';

const faces = partsOf((pieces) => addWheelFaces(pieces.group(0, 0)));
const sides = (colour: string) =>
    new Set(faces.filter((part) => part.colour === colour).map(({ box }) => Math.sign(box.min.z)));

describe('the wheel’s two sides', () => {
    it('shows the face on the north side only, in front of a sunburst', () => {
        expect(sides('141214')).toEqual(new Set([-1]));
        expect(sides('f7f2e8')).toEqual(new Set([-1]));
        const nearest = (colour: string) =>
            Math.min(...faces.filter((part) => part.colour === colour).map((p) => p.box.min.z));
        expect(nearest('141214')).toBeLessThan(nearest('f4b72a'));
    });

    it('shows a plain sunburst on both sides', () => {
        expect(sides('f4b72a')).toEqual(new Set([-1, 1]));
    });

    it('has no shared planes to flicker', () => {
        expect(flickering(faces, 0.0005)).toEqual([]);
    });
});

describe('the sign in the coaster’s loop', () => {
    const near = partsOf((pieces) => addIncredicoaster(pieces, RESORT)).filter(({ box }) => {
        const { x, y, z } = box.getCenter(box.min.clone());
        return Math.hypot(x - DISC.x, z - DISC.z) < 1.1 && Math.abs(y - DISC.y) < 1.1;
    });

    it('spells its nine letters and shows the ball', () => {
        const strokes = near.filter(({ colour }) => colour === 'c4202e');
        // P 4, I 1, X 2, A 3, R 5, then P 4, I 1, E 4, R 5
        expect(strokes).toHaveLength(29);
        expect(near.filter(({ colour }) => colour === 'f2c51f')).toHaveLength(1);
        expect(near.filter(({ colour }) => colour === 'd8242c')).toHaveLength(5);
    });

    it('is wider than the loop, without reaching the ground', () => {
        expect(DISC.radius).toBeGreaterThan(LOOP.radius);
        expect(DISC.y - DISC.radius).toBeGreaterThan(0.9);
    });

    it('stands behind the loop as seen from the bay, clear of the train', () => {
        const nearness = (x: number, z: number) => (x - LOOP.x) * 0.469 - (z - LOOP.z) * 0.883;
        const letters = near.filter(({ colour }) => ['c4202e', 'f2c51f'].includes(colour));
        const front = letters.flatMap(({ corners }) => corners.map(({ x, z }) => nearness(x, z)));
        const { pier } = pierCoasters(RESORT);
        const track = pier.getSpacedPoints(4000).filter(inLoop);
        const [back, half] = [Math.min(...track.map(({ x, z }) => nearness(x, z))), 0.07];
        const low = track.filter(({ y }) => y > 1.3).map(({ x, z }) => nearness(x, z));
        expect(Math.max(...front)).toBeLessThan(Math.min(...low) - half);
        expect(nearness(DISC.x, DISC.z)).toBeLessThan(back - half);
    });
});

describe('the lift at the top of the Guardians tower', () => {
    const moments = Array.from({ length: EVERY * 30 }, (_, i) => i / 30);
    const inView = (height: number) => height > OPENING.low;

    it('drops three times while the doors are open, then rests behind them', () => {
        const drops = moments.filter(
            (t) => inView(liftAt(t).height) && !inView(liftAt(t + 1 / 30).height),
        );
        expect(drops).toHaveLength(3);
        expect(drops.every((t) => liftAt(t).open === 1)).toBe(true);
        const shut = moments.filter((t) => liftAt(t).open === 0);
        expect(shut.length / moments.length).toBeGreaterThan(0.5);
        expect(shut.every((t) => !inView(liftAt(t).height))).toBe(true);
    });

    it('falls faster than it climbs, and never jumps', () => {
        const steps = moments.map((t) => liftAt(t + 1 / 30).height - liftAt(t).height);
        expect(-Math.min(...steps)).toBeGreaterThan(Math.max(...steps) * 1.4);
        expect(-Math.min(...steps)).toBeLessThan(0.15);
    });

    it('has two lanes left of the dark slot and one right of it, clear of each other', () => {
        const [half, sides] = [OPENING.half, LANES.map(({ x }) => x)];
        expect(sides).toHaveLength(3);
        expect(sides.filter((x) => x + half < SLOT[0])).toHaveLength(2);
        expect(sides.filter((x) => x - half > SLOT[1])).toHaveLength(1);
    });

    it('opens one lane at a time, and each of them in turn', () => {
        const open = moments.map((t) => LANES.map((_, i) => liftAt(t, i).open > 0));
        expect(open.every((lanes) => lanes.filter(Boolean).length <= 1)).toBe(true);
        for (const [i] of LANES.entries()) expect(open.some((lanes) => lanes[i])).toBe(true);
    });

    it('runs only while the ride does', () => {
        const id = RIDES.find(({ name }) => name === 'Guardians of the Galaxy')?.id ?? '';
        expect(guardiansRuns([{ id, kind: 'wait', minutes: 40 }])).toBe(true);
        expect(guardiansRuns([{ id, kind: 'down' }])).toBe(false);
        expect(guardiansRuns([{ id: 'other', kind: 'open' }])).toBe(false);
    });
});
