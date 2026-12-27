import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { RIDES } from '../shared/rides';
import { CARS_WHIRLS, DANCERS } from '../page/scene/cars-whirls';
import { createUniforms } from '../page/scene/materials';
import { createWhirls, type Whirl } from '../page/scene/whirl';
import { WHIRLS } from '../page/scene/whirling-rides';

const placesOf = (whirl: Whirl, seconds: number): Vector3[] => {
    const rides = createWhirls([whirl], createUniforms());
    rides.move(seconds);
    const [matrix, places] = [new Matrix4(), [] as Vector3[]];
    rides.object.traverse((part) => {
        if (!(part instanceof InstancedMesh)) return;
        for (let i = 0; i < part.count; i++) {
            part.getMatrixAt(i, matrix);
            places.push(new Vector3(0.3, 0, 0.1).applyMatrix4(matrix));
        }
    });
    return places;
};
const moved = (a: readonly Vector3[], b: readonly Vector3[]) =>
    Math.max(...a.map((place, i) => place.distanceTo(b[i] ?? place)));

describe('the rides that spin', () => {
    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'names a real ride: %s',
        (name) => {
            expect(RIDES.some((ride) => ride.name === name)).toBe(true);
        },
    );

    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'is already moving when the page opens: %s',
        (_, whirl) => {
            expect(moved(placesOf(whirl, 0), placesOf(whirl, 1))).toBeGreaterThan(0.04);
        },
    );

    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'never jumps from one frame to the next: %s',
        (_, whirl) => {
            const long = whirl.cycle.run + whirl.cycle.rest;
            let before = placesOf(whirl, 0);
            for (let at = 0.1; at < long; at += 0.1) {
                const after = placesOf(whirl, at);
                expect(moved(before, after), `at ${at.toFixed(1)}`).toBeLessThan(0.35);
                before = after;
            }
        },
    );

    it.each(WHIRLS.map((whirl) => [whirl.ride, whirl] as const))(
        'stands still while it is closed: %s',
        (name, whirl) => {
            const rides = createWhirls([whirl], createUniforms());
            const id = RIDES.find((ride) => ride.name === name)?.id ?? '';
            rides.show([{ id, kind: 'closed' }]);
            const matrixOf = () => {
                const found: number[] = [];
                rides.object.traverse((part) => {
                    if (part instanceof InstancedMesh) found.push(...part.instanceMatrix.array);
                });
                return found;
            };
            const before = matrixOf();
            rides.move(5);
            expect(matrixOf()).toEqual(before);
        },
    );
});

describe('the vehicles in Cars Land', () => {
    const middles = (whirl: Whirl, part: string, seconds: number) => {
        const rides = createWhirls([whirl], createUniforms());
        rides.move(seconds);
        const mesh = rides.object.getObjectByName(part);
        if (!(mesh instanceof InstancedMesh)) throw new Error(`No ${part}`);
        const matrix = new Matrix4();
        return Array.from({ length: mesh.count }, (_, i) => {
            mesh.getMatrixAt(i, matrix);
            return new Vector3().setFromMatrixPosition(matrix);
        });
    };
    const closest = (places: readonly Vector3[]) =>
        Math.min(...places.flatMap((a, i) => places.slice(i + 1).map((b) => a.distanceTo(b))));

    it.each(CARS_WHIRLS.map((whirl, i) => [`${whirl.ride} ${i}`, whirl] as const))(
        'never drive through each other: %s',
        (_, whirl) => {
            const part = whirl.parts[0]?.name ?? '';
            for (let at = 0; at < 100; at += 0.5)
                expect(closest(middles(whirl, part, at)), `at ${at}`).toBeGreaterThan(0.17);
        },
    );

    it('fills Luigi’s floor with cars', () => {
        expect(DANCERS).toBe(20);
    });
});
