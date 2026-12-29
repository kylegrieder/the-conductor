import { Box3, InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { thunderCurve } from '../page/scene/big-thunder-track';
import { createUniforms } from '../page/scene/materials';
import {
    CAR_PITCH,
    createMineTrains,
    FIRST_CAR,
    MINE_TRAINS,
    ORE_CARS,
} from '../page/scene/mine-trains';

const { object, move } = createMineTrains(createUniforms());
const meshOf = (name: string): InstancedMesh => {
    const mesh = object.getObjectByName(name);
    if (!(mesh instanceof InstancedMesh)) throw new Error(`No ${name}`);
    return mesh;
};
const [engines, cars] = [meshOf('mine-engines'), meshOf('ore-cars')];
const matrix = new Matrix4();
const placeOf = (mesh: InstancedMesh, i: number) => {
    mesh.getMatrixAt(i, matrix);
    return new Vector3().setFromMatrixPosition(matrix);
};
const trains = Array.from({ length: MINE_TRAINS }, (_, i) => i);
const places = (train: number) => [
    placeOf(engines, train),
    ...Array.from({ length: ORE_CARS }, (_, car) => placeOf(cars, train * ORE_CARS + car)),
];
const moments = Array.from({ length: 300 }, (_, i) => i * 0.37);

describe('the mine trains', () => {
    it('are an engine and five cars that stay coupled all the way round', () => {
        for (const seconds of moments) {
            move(seconds);
            for (const train of trains) {
                const gaps = places(train)
                    .slice(1)
                    .map((at, i) => at.distanceTo(places(train)[i] ?? at));
                expect(gaps).toHaveLength(5);
                gaps.forEach((gap, i) => {
                    const usual = i ? CAR_PITCH : FIRST_CAR;
                    expect(gap).toBeLessThan(usual * 1.02);
                    expect(gap).toBeGreaterThan(usual * 0.85);
                });
            }
        }
    });

    it('go forwards, with the engine in front', () => {
        for (const seconds of moments) {
            move(seconds);
            const before = trains.map((train) => placeOf(engines, train));
            const noses = trains.map((train) => {
                engines.getMatrixAt(train, matrix);
                return new Vector3(0, 0, 1).transformDirection(matrix);
            });
            const behind = trains.map((train) => placeOf(cars, train * ORE_CARS));
            move(seconds + 0.02);
            for (const train of trains) {
                const [at, nose, car] = [before[train], noses[train], behind[train]];
                if (!at || !nose || !car) throw new Error('A train is missing');
                expect(placeOf(engines, train).sub(at).dot(nose)).toBeGreaterThan(0.02);
                expect(car.sub(at).dot(nose)).toBeLessThan(-0.2);
            }
        }
    });

    it('never touch one another', () => {
        const long = FIRST_CAR + ORE_CARS * CAR_PITCH;
        expect(thunderCurve().getLength() / MINE_TRAINS).toBeGreaterThan(long * 2);
    });

    it('are no taller than the track has room for', () => {
        for (const mesh of [engines, cars]) {
            mesh.geometry.computeBoundingBox();
            const { max, min } = mesh.geometry.boundingBox ?? new Box3();
            expect(max.y).toBeLessThan(0.1825);
            expect(max.x - min.x).toBeLessThan(0.13);
        }
    });
});
