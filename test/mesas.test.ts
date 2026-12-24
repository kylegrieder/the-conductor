import { describe, expect, it } from 'vitest';

import { mesaTriangles } from '../page/scene/mesa-mesh';
import { contains, ring } from '../page/scene/outline';
import { plants } from '../page/scene/plants';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const mesa = (kind: string) => {
    const found = RESORT.mesas.find((known) => known.kind === kind);
    if (!found) throw new Error(`No ${kind} on the map`);
    return found;
};
const corners = (kind: string) =>
    mesaTriangles(mesa(kind), createRandom(3)).flatMap(({ points }) => [...points]);

describe('the rock scenery', () => {
    it('draws the Cadillac Range and Radiator Cap as rock, not buildings', () => {
        const inside = RESORT.buildings.filter(({ outline }) => {
            const [x = 0, z = 0] = outline;
            return contains(ring(mesa('cap').outline), x, z);
        });
        expect(inside).toEqual([]);
        const huge = RESORT.buildings.filter(({ height, outline }) => {
            const [x = 0, z = 0] = outline;
            return height >= 2.8 && x > -10 && x < 14 && z > 40;
        });
        expect(huge).toEqual([]);
        expect(RESORT.mesas.filter(({ kind }) => kind === 'range')).toHaveLength(2);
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
        const heights = corners('range').map(([, y]) => y);
        const top = Math.max(...heights);
        expect(top).toBeGreaterThan(2.4);
        expect(top).toBeLessThan(4.5);
        expect(heights.filter((y) => y > top * 0.9).length / heights.length).toBeLessThan(0.1);
        expect(Math.min(...heights)).toBe(0);
    });

    it('stays inside its outline', () => {
        const outline = ring(mesa('range').outline);
        const high = corners('range').filter(([, y]) => y > 0.01);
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
