import { Vector2 } from 'three';
import { describe, expect, it } from 'vitest';

import { contains, points, ring, segments } from '../page/scene/outline';
import { createRandom } from '../page/scene/random';
import { CROSSINGS, TOON_DRIVE } from '../page/scene/toontown-ground';
import { toontownWoods } from '../page/scene/toontown-woods';
import { RESORT } from './map-fixture';

const ROADS = TOON_DRIVE.flatMap(segments);
const ROOMY = ROADS.flatMap(([from, to]) => [0, 0.5, 1].map((t) => from.clone().lerp(to, t)));

describe('Toontown Drive', () => {
    it('runs outside every building', () => {
        const blocks = RESORT.buildings.map(({ outline }) => ring(outline));
        expect(ROOMY.filter(({ x, y }) => blocks.some((b) => contains(b, x, y)))).toEqual([]);
    });

    it('has its crossings square across it', () => {
        for (const [x, z, turn] of CROSSINGS) {
            const at = new Vector2(x, z);
            const [away, [from, to]] = ROADS.map((road) => {
                const [a, b] = road;
                const along = b.clone().sub(a);
                const share = Math.min(
                    1,
                    Math.max(0, at.clone().sub(a).dot(along) / along.lengthSq()),
                );
                return [a.clone().add(along.multiplyScalar(share)).distanceTo(at), road] as const;
            }).reduce((best, next) => (next[0] < best[0] ? next : best));
            expect(away).toBeLessThan(0.1);
            const way = to.clone().sub(from).normalize();
            expect(Math.abs(way.x * Math.sin(turn) + way.y * Math.cos(turn))).toBeLessThan(0.35);
        }
    });
});

describe('the woods along Toontown’s railroad', () => {
    it('are dense, and grow only where the map has woods', () => {
        const woods = toontownWoods(RESORT, createRandom(1993));
        expect(woods.length).toBeGreaterThan(60);
        const banks = RESORT.green.filter(({ kind }) => kind === 'wood');
        const astray = woods.filter(
            ({ x, z }) => !banks.some(({ outline }) => contains(points(outline), x, z)),
        );
        expect(astray).toEqual([]);
    });
});
