import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBusHours } from '../page/scene/bus-hours';
import { busLines, busPlace, turnsInAfter } from '../page/scene/bus-line';
import { createBuses } from '../page/scene/buses';
import { createUniforms } from '../page/scene/materials';
import { CLOSED, STEP_MS } from '../shared/contract';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';
import { flatSeries, makeSnapshot, NOW } from './snapshot-fixture';

const HOUR = 3_600_000;
const id = RIDES[0]?.id ?? '';
// Open until an hour before now.
const night = flatSeries(CLOSED, 20).map((wait, i) => (i > 276 ? CLOSED : wait));
const closed = makeSnapshot({ rides: [{ id, series: night }] });
const lines = busLines(RESORT);

describe('the hours that the buses keep', () => {
    it('end when the lights of the parks go down', () => {
        const hours = createBusHours();
        expect(hours.areOn(closed, NOW, NOW - 2 * HOUR)).toBe(true);
        expect(hours.areOn(closed, NOW, NOW - HOUR + 2 * STEP_MS)).toBe(false);
        expect(hours.areOn(closed, NOW, NOW)).toBe(false);
        expect(hours.areOn(undefined, NOW, NOW)).toBe(true);
    });

    it('go by what is known now for the minute to come', () => {
        const hours = createBusHours();
        expect(hours.areOn(closed, NOW, NOW + 40_000, NOW)).toBe(false);
        const open = makeSnapshot({ rides: [{ id, series: flatSeries(20) }] });
        expect(hours.areOn(open, NOW, NOW + 40_000, NOW)).toBe(true);
    });
});

describe('a bus', () => {
    it('leaves the boulevard when it is said to', () => {
        for (const line of lines) {
            const [x, z] = line.route.off[0] ?? [NaN, NaN];
            const wait = turnsInAfter(line, 0, 0);
            const { at } = busPlace(line, 0, wait);
            expect(at.distanceTo(new Vector3(x, at.y, z))).toBeLessThan(0.3);
        }
    });

    it('comes only if it can turn in before the lights go down, and drives off if it did', () => {
        const buses = createBuses(RESORT, createUniforms());
        const sizes = () =>
            buses.object.children.flatMap((mesh) => {
                if (!(mesh instanceof InstancedMesh)) return [];
                return Array.from({ length: mesh.count }, (_, i) => {
                    const matrix = new Matrix4();
                    mesh.getMatrixAt(i, matrix);
                    return new Vector3().setFromMatrixScale(matrix).x;
                });
            });
        const seen = () => sizes().filter((size) => size > 0.01).length;
        buses.move(500);
        const all = seen();
        buses.move(500, () => false);
        expect(seen()).toBe(0);
        // The lights went down just now.
        buses.move(500, (seconds) => seconds <= 0);
        const left = seen();
        expect(left).toBeGreaterThan(0);
        expect(left).toBeLessThan(all);
        buses.move(1000, (seconds) => seconds <= -500);
        expect(seen()).toBe(0);
    });
});
