import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addAirfieldEntry } from '../page/scene/airfield-entry';
import { addMill } from '../page/scene/eureka-mill';
import { chartCourse } from '../page/scene/boat-course';
import { ROUTES } from '../page/scene/boat-routes';
import { AQUEDUCT, FROG_JUMP, HIGH_RIVER, LIFT, LOW_RIVER } from '../page/scene/grizzly-rapids';
import type { Pieces } from '../page/scene/pieces';
import { spaced, type Point } from '../page/scene/timber';
import { flickering, floating, mappedParts, partsOf } from './parts';

const mapped = mappedParts([-19, -4], [5, 28]);
// Neighbours on the map share walls that no camera sees.
const onTheMap = flickering(mapped, 0.02);

const MODELS: readonly (readonly [string, (pieces: Pieces) => void])[] = [
    ["airfield's entrance", addAirfieldEntry],
    ['Eureka mill', addMill],
];

describe('the models of Grizzly Peak', () => {
    it.each(MODELS)('have no part that hangs in mid-air: %s', (_, draw) => {
        const parts = partsOf(draw);
        const loose = floating([...parts, ...mapped]).filter((part) => parts.includes(part));
        const spots = loose.map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it.each(MODELS)('have no two colours in one plane: %s', (_, draw) => {
        const pairs = flickering([...partsOf(draw), ...mapped], 0.02);
        expect(pairs.filter((pair) => !onTheMap.includes(pair))).toEqual([]);
    });

    it('carry the rafts on water all the way, with no gap at the top of the lift', () => {
        const water = [LIFT, HIGH_RIVER, LOW_RIVER, AQUEDUCT, FROG_JUMP].flatMap((line) =>
            spaced(line, 0.04),
        );
        const course = chartCourse(ROUTES.rapids);
        const adrift = Array.from({ length: 1200 }, (_, i): Point => {
            const { x, y, z } = course.pointAt((i / 1200) * course.length, new Vector3());
            return [x, y, z];
        }).filter(
            ([x, y, z]) =>
                y > 0.15 &&
                !water.some(
                    ([wx, wy, wz]) => Math.hypot(wx - x, wz - z) < 0.1 && Math.abs(wy - y) < 0.09,
                ),
        );
        expect(adrift.map((spot) => spot.map((n) => +n.toFixed(2)))).toEqual([]);
    });
});
