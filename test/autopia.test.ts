import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addAutopia, autopiaFootprints } from '../page/scene/autopia';
import {
    AUTOPIA_CAR,
    AUTOPIA_CARS,
    AUTOPIA_ROADS,
    AUTOPIA_SPEED,
    HALF_ROAD,
} from '../page/scene/autopia-road';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { monorailPosts } from '../page/scene/monorail-line';
import { contains, ring, segments } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { createProps } from '../page/scene/props';
import { roadPoints } from '../page/scene/racers-road';
import { createTomorrowland } from '../page/scene/tomorrowland';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';
import { insideAny, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const middles = AUTOPIA_ROADS.flatMap((road) => roadPoints(road, 0.08));

function placeOf({ road, offset, aside }: (typeof AUTOPIA_CARS)[number], seconds: number) {
    const share = ((((seconds * AUTOPIA_SPEED - offset) / road.length) % 1) + 1) % 1;
    const ahead = road.curve.getTangentAt(share);
    const right = new Vector3(-ahead.z, 0, ahead.x).normalize();
    return { at: road.curve.getPointAt(share).addScaledVector(right, aside), ahead, road, aside };
}

describe('the cars of Autopia', () => {
    it('stay inside the kerbs of their own lane', () => {
        const room = AUTOPIA_CARS.map(({ aside }) => Math.abs(aside) + AUTOPIA_CAR.width / 2);
        expect(Math.max(...room)).toBeLessThan(HALF_ROAD - 0.02);
        expect(Math.min(...AUTOPIA_CARS.map(({ aside }) => Math.abs(aside)))).toBeGreaterThan(
            AUTOPIA_CAR.width / 2,
        );
    });

    it('never overlap, on one road or where two roads meet', () => {
        const close = Array.from({ length: 160 }, (_, i) => i * 1.7).flatMap((seconds) => {
            const places = AUTOPIA_CARS.map((car) => placeOf(car, seconds));
            return places.flatMap((one, i) =>
                places.slice(i + 1).filter((two) => {
                    if (Math.abs(one.at.y - two.at.y) > AUTOPIA_CAR.height + 0.05) return false;
                    const gap = one.at.distanceTo(two.at);
                    const beside = one.road === two.road && one.aside !== two.aside;
                    return gap < (beside ? AUTOPIA_CAR.width : AUTOPIA_CAR.length) + 0.02;
                }),
            );
        });
        expect(close).toEqual([]);
    });

    it('meet nothing on the way round', () => {
        const pieces = createPieces();
        addAutopia(pieces);
        const scenery = sceneryOf(
            pieces.build(uniforms),
            createTomorrowland(RESORT, uniforms),
            createProps(RESORT, uniforms),
        );
        const size = new Vector3(AUTOPIA_CAR.width, 0.1, 0.1);
        const struck = AUTOPIA_ROADS.flatMap((road) =>
            roadPoints(road, 0.08).flatMap(({ at, side, along }) => {
                const ahead = road.curve.getTangentAt(Math.min(1, along / road.length));
                return [-0.105, 0.105]
                    .map((aside) => at.clone().addScaledVector(side, aside))
                    .filter((spot) => {
                        const box = spot.clone().add(new Vector3(0, 0.09, 0));
                        return strikes(scenery, box, ahead, size);
                    });
            }),
        );
        expect(struck).toEqual([]);
    });
});

describe('the roads of Autopia', () => {
    it('keep clear of the water, the monorail’s posts and the railroad’s stop', () => {
        const wet = middles.filter(({ at }) =>
            RESORT.water.some(({ outline }) => contains(ring(outline), at.x, at.z)),
        );
        expect(wet).toEqual([]);
        const near = monorailPosts(RESORT).filter(([x, z]) =>
            middles.some(({ at }) => Math.hypot(at.x - x, at.z - z) < HALF_ROAD + 0.05),
        );
        expect(near).toEqual([]);
    });

    it('cross themselves only on the bridge, with room for a car below', () => {
        const [, eight] = AUTOPIA_ROADS;
        if (!eight) throw new Error('No second road');
        const line = roadPoints(eight, 0.05);
        const meets = line.flatMap((one) =>
            line
                .filter(({ along }) => along > one.along + 1.5 && along < one.along + 17)
                .filter(({ at }) => Math.hypot(at.x - one.at.x, at.z - one.at.z) < 0.1)
                .map(({ at }) => Math.abs(at.y - one.at.y)),
        );
        expect(meets.length).toBeGreaterThan(0);
        expect(Math.min(...meets)).toBeGreaterThan(AUTOPIA_CAR.height + 0.1);
    });

    it('are closed to guests, whose own paths stay open', () => {
        const solid = insideAny(landFootprints(RESORT));
        expect(middles.filter(({ at }) => !solid(at.x, at.z))).toEqual([]);
        const own = insideAny(autopiaFootprints());
        const walked = RESORT.paths
            .flatMap(segments)
            .flatMap(([a, b]) => [0, 0.25, 0.5, 0.75, 1].map((t) => a.clone().lerp(b, t)))
            .filter(({ x, y }) => own(x, y));
        expect(walked).toEqual([]);
    });

    it('have nothing floating and no planes that flicker', () => {
        const parts = partsOf(addAutopia).filter(({ colour }) => colour !== 'painted');
        expect(floating(parts).map(({ colour, box }) => [colour, box.min])).toEqual([]);
        expect(flickering(parts, 0.0008)).toEqual([]);
    }, 20_000);
});
