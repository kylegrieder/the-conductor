import { describe, expect, it } from 'vitest';

import { addCadillacRange } from '../page/scene/cadillac-range';
import { createUniforms } from '../page/scene/materials';
import { mesaTriangles } from '../page/scene/mesa-mesh';
import { addOrnamentValley, RADIATOR_CAP } from '../page/scene/ornament-valley';
import { contains, ring } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const mesa = (kind: string) => {
    const found = RESORT.mesas.find((known) => known.kind === kind);
    if (!found) throw new Error(`No ${kind} on the map`);
    return found;
};
// The rock of Cars Land, which is modelled instead of raised from the map.
const range = (() => {
    const pieces = createPieces();
    addCadillacRange(pieces.group(0, 0));
    addOrnamentValley(pieces.group(0, 0));
    return pieces.build(createUniforms());
})();
const corners = () => {
    const { array } = range.geometry.getAttribute('position');
    return Array.from({ length: array.length / 3 }, (_, i): readonly [number, number, number] => [
        array[i * 3] ?? 0,
        array[i * 3 + 1] ?? 0,
        array[i * 3 + 2] ?? 0,
    ]);
};

describe('the rock scenery', () => {
    it('draws the Cadillac Range and Radiator Cap as rock, not buildings', () => {
        const inside = RESORT.buildings.filter(({ outline }) => {
            const [x = 0, z = 0] = outline;
            return Math.hypot(x - RADIATOR_CAP[0], z - RADIATOR_CAP[1]) < 1.5;
        });
        expect(inside).toEqual([]);
        const huge = RESORT.buildings.filter(({ height, outline }) => {
            const [x = 0, z = 0] = outline;
            return height >= 2.8 && x > -10 && x < 14 && z > 40;
        });
        expect(huge).toEqual([]);
        const cap = corners().filter(
            ([x, y, z]) => y > 1 && Math.hypot(x - RADIATOR_CAP[0], z - RADIATOR_CAP[1]) < 1.5,
        );
        expect(cap.length).toBeGreaterThan(50);
    });

    it('draws Castle Rock on Tom Sawyer Island as rock', () => {
        const rock = RESORT.mesas.find(({ outline }) => contains(ring(outline), -24.2, -38.9));
        if (!rock) throw new Error('Castle Rock is missing');
        const tops = mesaTriangles(rock, createRandom(3)).flatMap(({ points }) =>
            points.map(([, y]) => y),
        );
        expect(Math.max(...tops)).toBeGreaterThan(rock.height * 0.8);
    });

    it('rises into uneven peaks, and never into one flat block', () => {
        const heights = corners().map(([, y]) => y);
        const top = Math.max(...heights);
        expect(top).toBeGreaterThan(2.4);
        expect(top).toBeLessThan(4.7);
        expect(heights.filter((y) => y > top * 0.9).length / heights.length).toBeLessThan(0.1);
        expect(Math.min(...heights)).toBeCloseTo(0, 1);
    });

    it('stays inside its outline', () => {
        const outline = ring(mesa('castlerock').outline);
        const high = mesaTriangles(mesa('castlerock'), createRandom(3))
            .flatMap(({ points }) => [...points])
            .filter(([, y]) => y > 0.01);
        expect(high.every(([x, , z]) => contains(outline, x, z))).toBe(true);
    });

    it('has no trees growing out of the middle of it', () => {
        const outlines = RESORT.mesas.map(({ outline }) => ring(outline));
        const buried = plants(RESORT, createRandom(1)).filter(({ x, z }) =>
            outlines.some((outline) => contains(outline, x, z)),
        );
        expect(buried).toEqual([]);
    });
});
