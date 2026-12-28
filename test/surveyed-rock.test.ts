import { describe, expect, it } from 'vitest';

import { CLIFF, PINNACLES } from '../page/scene/black-spire-rocks';
import { points } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { addSurveyedRock, ROCK_PATCHES, rockStrips, rockTop } from '../page/scene/surveyed-rock';
import { RESORT } from './map-fixture';

describe("the surveyed rock of Galaxy's Edge", () => {
    it('has a height or a gap for every place in its rows', () => {
        for (const { heights, columns } of ROCK_PATCHES) {
            expect(heights.length % columns).toBe(0);
            expect(heights).toMatch(/^[0-9a-zA-Z.]+$/);
        }
    });

    it('stands as high as the buildings beside it, and nowhere else', () => {
        const [x, z, width] = rockStrips()[4] ?? [0, 0, 0];
        expect(rockTop(x + width / 2, z)).toBeGreaterThan(0.1);
        expect(rockTop(-24, -59)).toBe(0);
    });

    it('hides the south wall of Rise of the Resistance', () => {
        const hall = RESORT.buildings.find(({ outline: [x, z] }) => x === -41 && z === -61.5);
        const south = points(hall?.outline ?? []).filter(({ x, y }) => x > -38.5 && y > -62);
        expect(south.length).toBeGreaterThan(6);
        const open = south.filter(({ x, y }) => rockTop(x, y) < 1.85);
        expect(open.map(({ x, y }) => [x, y])).toEqual([]);
    });

    it('carries the tallest spire where the survey found it', () => {
        const [tallest] = [...PINNACLES].sort((a, b) => b.top - a.top);
        expect(tallest?.at).toEqual([-19.85, -67]);
    });

    it('reaches from the ground up without a broken point', () => {
        const pieces = createPieces();
        const ys: number[] = [];
        addSurveyedRock(
            (shape) => {
                const at = shape.getAttribute('position');
                for (let i = 0; i < at.count; i++) ys.push(at.getY(i));
                return pieces.group(0, 0)(shape, 'painted', [0, 0, 0]);
            },
            CLIFF,
            CLIFF,
            2,
        );
        expect(ys.every(Number.isFinite)).toBe(true);
        expect(Math.min(...ys)).toBe(0);
        expect(Math.max(...ys)).toBeGreaterThan(3);
    });
});
