import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { buildingMesh } from '../page/scene/building-mesh';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { contains, points, ring, segments } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { railroadCurve } from '../page/scene/railroad-line';
import { createRandom } from '../page/scene/random';
import { smallworld } from '../page/scene/small-world';
import {
    CANAL_BOATS,
    addSmallWorldGrounds,
    smallWorldFootprints,
} from '../page/scene/small-world-grounds';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';
import { insideAny, sceneryOf, strikes } from './sweep';

const prop = RESORT.props.find(({ kind }) => kind === 'smallworld');
if (!prop) throw new Error('No small world on the map');
const { x, z, turn } = prop;
const front = partsOf((pieces) => smallworld(pieces.group(x, z, 1, { turn })));
const grounds = partsOf((pieces) => addSmallWorldGrounds(pieces, RESORT));

function modelled(): Mesh {
    const pieces = createPieces();
    smallworld(pieces.group(x, z, 1, { turn }));
    addSmallWorldGrounds(pieces, RESORT);
    return pieces.build(createUniforms());
}

describe('the front of the canal boat ride', () => {
    it('rises in many steps to one highest spire', () => {
        const tops = front.map(({ box }) => box.max.y);
        expect(Math.max(...tops)).toBeGreaterThan(2.2);
        expect(Math.max(...tops)).toBeLessThan(2.8);
        expect(new Set(tops.map((top) => top.toFixed(1))).size).toBeGreaterThan(12);
    });

    it('lets the trains pass between the clock tower and the wall', () => {
        const scenery = sceneryOf(modelled());
        const curve = railroadCurve(RESORT.railroad);
        const steps = Math.ceil(curve.getLength() / 0.05);
        const struck = Array.from({ length: steps }, (_, i) => i / steps).filter((share) => {
            const at = curve.getPointAt(share);
            if (at.x < 5 || at.x > 17 || at.z > -58) return false;
            const middle = at.clone().add(new Vector3(0, 0.2, 0));
            return strikes(
                scenery,
                middle,
                curve.getTangentAt(share),
                new Vector3(0.36, 0.36, 0.1),
            );
        });
        expect(struck).toEqual([]);
    });

    it('has nothing floating and no planes that flicker', () => {
        expect(floating(front).map(({ colour, box }) => [colour, box.min])).toEqual([]);
        expect(flickering(front, 0.0004)).toEqual([]);
        expect(floating(grounds).map(({ colour, box }) => [colour, box.min])).toEqual([]);
        expect(flickering(grounds, 0.0004)).toEqual([]);
    });
});

describe('the canal and the mall', () => {
    const [canal] = RESORT.water.filter(({ outline }) => contains(ring(outline), 11.8, -59.6));

    it('keeps every boat on the water and apart from the others', () => {
        if (!canal) throw new Error('No canal on the map');
        const dry = CANAL_BOATS.filter(
            ([bx, bz]) =>
                !contains(ring(canal.outline), bx, bz) ||
                canal.holes.some((hole) => contains(ring(hole), bx, bz)),
        );
        expect(dry).toEqual([]);
        const gaps = CANAL_BOATS.flatMap(([ax, az], i) =>
            CANAL_BOATS.slice(i + 1).map(([bx, bz]) => Math.hypot(ax - bx, az - bz)),
        );
        expect(Math.min(...gaps)).toBeGreaterThan(0.44);
    });

    it('leaves the middle of the mall open, but not the shop or the seats', () => {
        const solid = insideAny(landFootprints(RESORT));
        const mall = RESORT.paths
            .flatMap(segments)
            .flatMap(([a, b]) => [a, b, a.clone().lerp(b, 0.5)])
            .filter(({ x: px, y }) => px > 9 && px < 16 && y > -58.3 && y < -57.2);
        expect(mall.length).toBeGreaterThan(5);
        expect(mall.filter((at) => solid(at.x, at.y))).toEqual([]);
        expect(solid(8.55, -59.5)).toBe(true);
        expect(smallWorldFootprints().every((outline) => points(outline).length > 3)).toBe(true);
    });

    it('draws no cottages where the round shops stand', () => {
        const { positions } = buildingMesh(RESORT, createRandom(1));
        const near = (sx: number, sz: number) =>
            Array.from({ length: positions.length / 3 }, (_, i) => i * 3).filter(
                (i) => Math.hypot((positions[i] ?? 0) - sx, (positions[i + 2] ?? 0) - sz) < 0.7,
            ).length;
        expect(near(8.55, -59.5)).toBe(0);
        expect(near(8.1, -56.9)).toBe(0);
    });
});
