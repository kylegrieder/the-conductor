import { describe, expect, it } from 'vitest';

import { addShopsWest, SHOPS } from '../page/scene/shops-west';
import { signalPosts, streetLamps } from '../page/scene/street-furniture';
import { points, segments } from '../page/scene/outline';
import { LANE } from '../page/scene/streets';
import { RESORT } from './map-fixture';
import { flickering, floating, partsOf } from './parts';

const roads = RESORT.streets
    .filter(({ kind }) => kind !== 'freeway')
    .flatMap(({ line, lanes }) =>
        segments(line).map((part) => ({ part, half: (lanes * LANE) / 2 })),
    );
const onRoad = ({ x, z }: { readonly x: number; readonly z: number }) =>
    roads.some(({ part: [a, b], half }) => {
        const [dx, dz] = [b.x - a.x, b.y - a.y];
        const share = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
        if (share < 0 || share > 1) return false;
        return Math.hypot(a.x + dx * share - x, a.y + dz * share - z) < half - 0.02;
    });

describe('the streets round the resort', () => {
    it('have signals at the crossings on the map, on the kerb', () => {
        const signals = signalPosts(RESORT);
        expect(signals.length).toBeGreaterThan(20);
        const spots = points(RESORT.surroundings.signals);
        for (const { x, z } of signals) {
            expect(Math.min(...spots.map((at) => Math.hypot(at.x - x, at.y - z)))).toBeLessThan(3);
        }
        expect(signals.filter(onRoad).length / signals.length).toBeLessThan(0.2);
    });

    it('have rows of lamps beside the avenues', () => {
        const lamps = streetLamps(RESORT);
        expect(lamps.length).toBeGreaterThan(150);
        expect(lamps.filter(onRoad).length / lamps.length).toBeLessThan(0.06);
    });
});

describe('the western shops and the gateway', () => {
    const parts = partsOf(addShopsWest);

    it('hold together and share no plane between two colours', () => {
        expect(floating(parts)).toEqual([]);
        expect(flickering(parts, 0.02)).toEqual([]);
    });

    it('stand apart from each other', () => {
        const overlaps = SHOPS.flatMap((a, i) =>
            SHOPS.slice(i + 1).filter(
                (b) => a.x[0] < b.x[1] && b.x[0] < a.x[1] && a.z[0] < b.z[1] && b.z[0] < a.z[1],
            ),
        );
        expect(overlaps).toEqual([]);
    });
});
