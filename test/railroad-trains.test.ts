import { InstancedMesh, Matrix4, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { railroadCurve } from '../page/scene/railroad-line';
import { CYCLE, railroadStops, timetable, TRAIN_LENGTH } from '../page/scene/railroad-timetable';
import { createRailroadTrains } from '../page/scene/railroad-trains';
import { RESORT } from './map-fixture';

const curve = railroadCurve(RESORT.railroad);
const length = curve.getLength();
const stops = railroadStops(curve);
const frontOf = timetable(stops, length);
const moments = Array.from({ length: 600 }, (_, i) => (i / 600) * CYCLE * 4);
const wrapped = (distance: number) => ((distance % length) + length) % length;

describe('the railroad’s timetable', () => {
    it('stops at all four stations, in the order the real trains do', () => {
        const names = ['tomorrowland', 'main street', 'new orleans square', 'toontown'];
        expect(stops.map(({ name }) => name)).toEqual(names);
        expect(stops.every(({ at }, i) => i === 0 || at > (stops[i - 1]?.at ?? 0))).toBe(true);
    });

    it('always has one train at or between each pair of stations', () => {
        const middle = (train: number, seconds: number) =>
            frontOf(train, seconds) - TRAIN_LENGTH / 2;
        const empty = moments.flatMap((seconds) => {
            const legs = stops.map(({ at }, leg) => {
                const next = stops[(leg + 1) % stops.length]?.at ?? 0;
                const long = wrapped(next - at);
                return [0, 1, 2, 3].filter((train) => {
                    const along = wrapped(middle(train, seconds) - at + 0.001);
                    return along <= long + 0.002;
                }).length;
            });
            return legs.some((trains) => trains < 1) ? [seconds] : [];
        });
        expect(empty).toEqual([]);
    });

    it('never lets one train catch another', () => {
        const gaps = moments.flatMap((seconds) => {
            const fronts = [0, 1, 2, 3].map((train) => wrapped(frontOf(train, seconds)));
            return fronts.flatMap((a, i) =>
                fronts.filter((_, j) => j !== i).map((b) => wrapped(b - a)),
            );
        });
        expect(Math.min(...gaps)).toBeGreaterThan(TRAIN_LENGTH * 1.5);
    });

    it('waits at each platform and only ever goes forward', () => {
        const steps = moments.map((t) => frontOf(1, t + 0.1) - frontOf(1, t));
        expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
        expect(steps.filter((step) => step < 1e-9).length / steps.length).toBeGreaterThan(0.1);
        expect(Math.max(...steps) / 0.1).toBeLessThan(1.6);
    });
});

describe('the railroad’s trains', () => {
    const trains = createRailroadTrains(curve, createUniforms());
    const engines = trains.object.children.filter(({ name }) => name === 'engine') as Mesh[];
    const cars = trains.object.children.filter(
        (child): child is InstancedMesh =>
            child instanceof InstancedMesh && child.name === 'carriages',
    );

    it('are four engines, each painted its own way, with five cars each', () => {
        expect(engines).toHaveLength(4);
        const paint = engines.map(({ geometry }) =>
            Array.from(geometry.getAttribute('color').array.slice(0, 6000)).join(),
        );
        expect(new Set(paint).size).toBe(4);
        expect(cars.every(({ count }) => count === 20)).toBe(true);
    });

    it('stay level from side to side on every slope and bend', () => {
        const [matrix, sideways] = [new Matrix4(), new Vector3()];
        const leans = moments.flatMap((seconds) => {
            trains.move(seconds);
            const turns = engines.map(({ quaternion }) =>
                matrix.makeRotationFromQuaternion(quaternion).clone(),
            );
            for (let i = 0; i < 20; i++) {
                cars[0]?.getMatrixAt(i, matrix);
                turns.push(matrix.clone());
            }
            return turns.map((turn) => Math.abs(sideways.setFromMatrixColumn(turn, 0).y));
        });
        expect(Math.max(...leans)).toBeLessThan(0.01);
    });

    it('stay on the rails and coupled', () => {
        const matrix = new Matrix4();
        for (const seconds of moments.filter((_, i) => i % 20 === 0)) {
            trains.move(seconds);
            const spots = Array.from({ length: 20 }, (_, i) => {
                cars[0]?.getMatrixAt(i, matrix);
                return new Vector3().setFromMatrixPosition(matrix);
            });
            spots.forEach((spot, i) => {
                const next = spots[i + 1];
                if (!next || (i + 1) % 5 === 0) return;
                expect(spot.distanceTo(next)).toBeLessThan(0.7);
                expect(spot.distanceTo(next)).toBeGreaterThan(0.62);
            });
        }
    });
});
