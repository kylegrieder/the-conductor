import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { blackSpireRockFootprints, CLIFF, PINNACLES } from '../page/scene/black-spire-rocks';
import { contains, points, ring } from '../page/scene/outline';
import { addSurveyedRock, ROCK_PATCHES, rockTop } from '../page/scene/surveyed-rock';
import { RESORT } from './map-fixture';

function corners(): readonly Vector3[] {
    const found: Vector3[] = [];
    addSurveyedRock(
        (shape) => {
            const at = shape.getAttribute('position');
            for (let i = 0; i < at.count; i++) found.push(new Vector3().fromBufferAttribute(at, i));
        },
        CLIFF,
        CLIFF,
        2,
    );
    return found;
}

// No guest is taller than this
const groundCorners = () => corners().filter(({ y }) => y < 0.24);

describe("the surveyed rock of Galaxy's Edge", () => {
    it('has a height or a gap for every place in its rows', () => {
        for (const { heights, columns } of ROCK_PATCHES) {
            expect(heights.length % columns).toBe(0);
            expect(heights).toMatch(/^[0-9a-zA-Z.]+$/);
        }
    });

    it('stands as high as the buildings beside it, and nowhere else', () => {
        // The top of the cliff over the ride's roof, and the courts in front of it
        expect(rockTop(-36, -59)).toBeGreaterThan(2.2);
        for (const [x, z] of [
            [-24, -59],
            [-21, -65],
            [-32.5, -57],
        ] as const)
            expect(rockTop(x, z)).toBe(0);
    });

    it('hides the south wall of Rise of the Resistance', () => {
        const hall = RESORT.buildings.find(({ outline: [x, z] }) => x === -41 && z === -61.5);
        const south = points(hall?.outline ?? []).filter(({ x, y }) => x > -38.5 && y > -62);
        expect(south.length).toBeGreaterThan(6);
        const open = south.filter(({ x, y }) => rockTop(x, y) < 2.1);
        expect(open.map(({ x, y }) => [x, y])).toEqual([]);
    });

    it('stands wholly on the ground that guests keep off', () => {
        const kept = blackSpireRockFootprints().map(ring);
        const loose = groundCorners().filter(
            ({ x, z }) => !kept.some((outline) => contains(outline, x, z)),
        );
        expect(loose.map(({ x, z }) => [x, z])).toEqual([]);
    });

    it('carries the tallest spire where the survey found it', () => {
        const [tallest] = [...PINNACLES].sort((a, b) => b.top - a.top);
        expect(tallest?.at).toEqual([-19.85, -67]);
    });

    it('reaches from the ground up without a broken point', () => {
        const heights = corners().map(({ y }) => y);
        expect(heights.every(Number.isFinite)).toBe(true);
        expect(Math.min(...heights)).toBe(0);
        expect(Math.max(...heights)).toBeGreaterThan(3);
    });
});
