import { describe, expect, it } from 'vitest';

import { landFootprints } from '../page/scene/land-footprints';
import { contains, ring, segments } from '../page/scene/outline';
import { roadPoints } from '../page/scene/racers-road';
import {
    COTTAGES,
    LITTLE_LINE,
    LITTLE_TRAIN,
    STORY_BOATS,
    TENT_PEAKS,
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
    it('floats its boats on the water, and stands its cottages on dry land', () => {
        expect(STORY_BOATS.filter(([x, z]) => !wet(x, z))).toEqual([]);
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
        const blocked = line.filter(
            ({ at }) =>
                wet(at.x, at.z) ||
                RESORT.buildings.some(({ outline }) => contains(ring(outline), at.x, at.z)),
        );
        expect(blocked).toEqual([]);
        const solid = insideAny(storybookFootprints());
        const walked = RESORT.paths
            .flatMap(segments)
            .flatMap(([a, b]) => [0, 0.5, 1].map((t) => a.clone().lerp(b, t)))
            .filter(({ x, y }) => solid(x, y));
        expect(walked).toEqual([]);
        const all = insideAny(landFootprints(RESORT));
        expect(line.filter(({ at }) => !all(at.x, at.z))).toEqual([]);
    });

    it('keeps its cars coupled without overlapping', () => {
        const offsets = [...new Set(littleTrainBoxes().map(({ offset }) => offset))];
        expect(offsets).toHaveLength(LITTLE_TRAIN.cars);
        const gaps = offsets
            .slice(1)
            .map((offset, i) => (offset - (offsets[i] ?? 0)) * LITTLE_LINE.length);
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
