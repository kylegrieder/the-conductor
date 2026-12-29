import { describe, expect, it } from 'vitest';

import { tentPosts } from '../page/scene/dumbo-pavilion';
import { landFootprints } from '../page/scene/land-footprints';
import { contains, ring, segments } from '../page/scene/outline';
import { roadPoints } from '../page/scene/racers-road';
import {
    COTTAGES,
    LITTLE_LINE,
    LITTLE_TRAIN,
    TENT_PEAKS,
    UNDER,
    addStorybook,
    littleTrainBoxes,
    storybookFootprints,
} from '../page/scene/storybook';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';
import { insideAny } from './sweep';

const wet = (x: number, z: number) =>
    RESORT.water.some(
        ({ outline, holes }) =>
            contains(ring(outline), x, z) && !holes.some((hole) => contains(ring(hole), x, z)),
    );

describe('the storybook canal', () => {
    it('stands its cottages on dry land', () => {
        expect(COTTAGES.filter(([x, z]) => wet(x, z))).toEqual([]);
    });

    it('has nothing floating in the air and no planes that flicker', () => {
        const parts = partsOf(addStorybook).filter(({ box }) => box.min.y < 1.4);
        expect(floating(parts).map(({ colour, box }) => [colour, box.min])).toEqual([]);
        expect(flickering(parts, 0.0006)).toEqual([]);
    });
});

describe('the little train', () => {
    const line = roadPoints(LITTLE_LINE, 0.1);

    it('runs on dry land, clear of every building and path', () => {
        // The map's own buttes are left out, because the track tunnels through them
        const standing = RESORT.buildings.filter(({ style }) => style !== 'drawn');
        const blocked = line.filter(
            ({ at }) =>
                // Bridges carry it over the canal, with room for the boats
                (at.y < 0.3 && wet(at.x, at.z)) ||
                (at.y < UNDER &&
                    standing.some(({ outline }) => contains(ring(outline), at.x, at.z))),
        );
        expect(blocked).toEqual([]);
        const solid = insideAny(storybookFootprints());
        const walked = RESORT.paths
            .flatMap(segments)
            .flatMap(([a, b]) => [0, 0.5, 1].map((t) => a.clone().lerp(b, t)))
            .filter(({ x, y }) => solid(x, y))
            // The path out to Casey Jr.'s platform ends beside the train
            .filter(({ x, y }) => Math.hypot(x + 2.7, y + 51.2) > 0.1);
        expect(walked).toEqual([]);
        const all = insideAny(landFootprints(RESORT));
        const low = line.filter(({ at }) => at.y < UNDER - 0.05);
        expect(low.filter(({ at }) => !all(at.x, at.z))).toEqual([]);
    });

    it('pulls its coupled cars behind the engine without overlapping', () => {
        const offsets = [...new Set(littleTrainBoxes().map(({ offset }) => offset))];
        expect(offsets).toHaveLength(LITTLE_TRAIN.cars * 2);
        const first = offsets.slice(0, LITTLE_TRAIN.cars);
        // A larger offset is further back along the track
        const gaps = first
            .slice(1)
            .map((offset, i) => (offset - (first[i] ?? 0)) * LITTLE_LINE.length);
        expect(Math.min(...gaps)).toBeGreaterThan(LITTLE_TRAIN.length);
        expect(Math.max(...gaps)).toBeLessThan(LITTLE_TRAIN.length * 1.4);
    });
});

describe('the theatre’s tent', () => {
    it('rises to its peaks inside the edge of the cloth', () => {
        const tent = RESORT.buildings.find(
            ({ style, outline }) => style === 'tent' && contains(ring(outline), 0, -61),
        );
        if (!tent) throw new Error('No tent on the map');
        expect(TENT_PEAKS.filter(([x, z]) => !contains(ring(tent.outline), x, z))).toEqual([]);
    });
});

describe('Casey Jr.’s crossings', () => {
    it('leave room for a train beneath the upper track', () => {
        const line = roadPoints(LITTLE_LINE, 0.06);
        const clashes = line.filter(({ at, along }) =>
            line.some((other) => {
                const apart = Math.abs(other.along - along);
                const near = Math.hypot(other.at.x - at.x, other.at.z - at.z) < 0.12;
                const rise = Math.abs(other.at.y - at.y);
                return Math.min(apart, LITTLE_LINE.length - apart) > 1 && near && rise < 0.28;
            }),
        );
        expect(clashes.map(({ at }) => [at.x, at.z])).toEqual([]);
    });
});

describe('Dumbo’s tents', () => {
    it('stand clear of the canal and of Casey Jr.’s track', () => {
        const line = roadPoints(LITTLE_LINE, 0.06);
        const struck = tentPosts().filter(
            ([x, z]) => wet(x, z) || line.some(({ at }) => Math.hypot(at.x - x, at.z - z) < 0.12),
        );
        expect(struck).toEqual([]);
    });
});
