import { InstancedMesh, Matrix4, Mesh, Ray, Vector3, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { rideAlongs, type RideAlongKey } from '../page/ride-alongs';
import { createBridges } from '../page/scene/bridges';
import { createBuildings } from '../page/scene/buildings';
import { createEmbankment } from '../page/scene/embankment';
import { createFences } from '../page/scene/fences';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { createPlanting } from '../page/scene/planting';
import { createRandom } from '../page/scene/random';
import { freshPose, ridePath } from '../page/scene/ride-path';
import { createRideBoats } from '../page/scene/ride-boats';
import { createStreets } from '../page/scene/streets';
import { createSurroundings } from '../page/scene/surroundings';
import { createTracks } from '../page/scene/tracks';
import { WHEEL } from '../page/scene/pal-a-round';
import { RESORT } from './map-fixture';

const keys = rideAlongs().map(([key]) => key);
const uniforms = createUniforms();

describe('a seat', () => {
    const moving = [
        createTracks(RESORT, uniforms),
        createRideBoats(uniforms),
        createLandmarks(RESORT, uniforms),
    ];
    const cars: InstancedMesh[] = [];
    for (const { object } of moving) {
        object.updateMatrixWorld(true);
        object.traverse((part) => {
            if (part instanceof InstancedMesh && part.name !== 'steam') cars.push(part);
        });
    }
    // How far from the middle of a big vehicle its guest may be.
    const FAR: Readonly<Partial<Record<RideAlongKey, number>>> = {
        monorail: 0.8,
        twain: 1.5,
        jungle: 0.45,
        // These hang far below or beside where they are fixed
        swings: 0.8,
        zephyr: 2.2,
        whirlwind: 0.6,
    };

    function nearestCar(eye: Vector3): number {
        const [matrix, at] = [new Matrix4(), new Vector3()];
        let nearest = Infinity;
        for (const mesh of cars) {
            for (let i = 0; i < mesh.count; i++) {
                mesh.getMatrixAt(i, matrix);
                at.setFromMatrixPosition(matrix.premultiply(mesh.matrixWorld));
                nearest = Math.min(nearest, at.distanceTo(eye));
            }
        }
        return nearest;
    }

    // The rockets are one piece, which its own test covers
    it.each(keys.filter((key) => key !== 'astro'))(
        'stays aboard its train on %s, even after hours',
        (key) => {
            const path = ridePath(key, RESORT);
            for (const since of [0, 36_000]) {
                for (let i = 0; i < 40; i++) {
                    const seconds = since + i * 5.3;
                    for (const each of moving) each.move(seconds, false);
                    const { eye, dark, room } = path.poseAt(seconds, freshPose());
                    // The racers' own cars wait outside while guests go through the show building
                    if (dark === 1 || (key === 'racers' && room !== undefined)) continue;
                    expect(nearestCar(eye)).toBeLessThan(FAR[key] ?? 0.4);
                }
            }
        },
    );
});

interface Step {
    readonly key: RideAlongKey;
    readonly from: Vector3;
    readonly to: Vector3;
}
const LAPS: Readonly<Partial<Record<RideAlongKey, number>>> = {
    railroad: 370,
    monorail: 500,
    twain: 600,
    canoes: 600,
    jungle: 350,
    storybook: 264,
    grizzly: 260,
};
const cellOf = (x: number, z: number) => `${Math.floor(x)},${Math.floor(z)}`;

// Every stretch that a guest can see, filed by the square of the map it lies in.
function stepsByCell(): ReadonlyMap<string, readonly Step[]> {
    const cells = new Map<string, Step[]>();
    // The wheel is traced as it stands, so its guest would seem to go round through its spokes
    for (const key of keys.filter((each) => each !== 'wheel')) {
        const path = ridePath(key, RESORT);
        let last = path.poseAt(0, freshPose());
        for (let seconds = 0.05; seconds < (LAPS[key] ?? 120); seconds += 0.05) {
            const pose = path.poseAt(seconds, freshPose());
            const far = pose.eye.distanceTo(last.eye);
            if (
                pose.room === undefined &&
                Math.min(pose.dark, last.dark) < 0.7 &&
                far > 0 &&
                far < 0.5
            ) {
                const cell = cellOf(pose.eye.x, pose.eye.z);
                const steps = cells.get(cell) ?? [];
                steps.push({ key, from: last.eye, to: pose.eye });
                cells.set(cell, steps);
            }
            last = pose;
        }
    }
    return cells;
}

const REACH = 0.2;
const SAMPLE_REACH = 3;

describe('a seat on the Pixar Pal-A-Round', () => {
    it('looks out from in front of the rim, all the way round', () => {
        const path = ridePath('wheel', RESORT);
        const [sin, cos] = [Math.sin(WHEEL.turn), Math.cos(WHEEL.turn)];
        for (let seconds = 0; seconds < 60; seconds += 0.5) {
            const { eye } = path.poseAt(seconds, freshPose());
            const forward = (eye.x - WHEEL.x) * sin + (eye.z - WHEEL.z) * cos;
            expect(forward, `${seconds}`).toBeLessThan(-0.27);
        }
    });
});

describe('the way that rides go', () => {
    const cells = stepsByCell();
    const found = new Set<string>();
    const corners = [new Vector3(), new Vector3(), new Vector3()] as const;
    const [ray, hit] = [new Ray(), new Vector3()];

    function meet(name: string): void {
        const [a, b, c] = corners;
        const [x0, x1] = [Math.min(a.x, b.x, c.x) - REACH, Math.max(a.x, b.x, c.x) + REACH];
        const [z0, z1] = [Math.min(a.z, b.z, c.z) - REACH, Math.max(a.z, b.z, c.z) + REACH];
        for (let x = Math.floor(x0); x <= x1; x++) {
            for (let z = Math.floor(z0); z <= z1; z++) {
                for (const { key, from, to } of cells.get(`${x},${z}`) ?? []) {
                    ray.origin.copy(from);
                    ray.direction.copy(to).sub(from).normalize();
                    if (!ray.intersectTriangle(a, b, c, false, hit)) continue;
                    if (hit.distanceTo(from) > to.distanceTo(from)) continue;
                    found.add(`${key}: ${name} at ${hit.x.toFixed(1)}, ${hit.z.toFixed(1)}`);
                }
            }
        }
    }

    function isNear({ elements }: Matrix4): boolean {
        const [x, z] = [elements[12] ?? 0, elements[14] ?? 0];
        for (let dx = -SAMPLE_REACH; dx <= SAMPLE_REACH; dx++) {
            for (let dz = -SAMPLE_REACH; dz <= SAMPLE_REACH; dz++) {
                if (cells.has(cellOf(x + dx, z + dz))) return true;
            }
        }
        return false;
    }

    function trace(name: string, root: Object3D): void {
        root.updateMatrixWorld(true);
        const [place, copy] = [new Matrix4(), new Matrix4()];
        root.traverse((part) => {
            if (!(part instanceof Mesh) || part.parent?.parent?.name === 'whirls') return;
            const { index, attributes } = part.geometry;
            const position = attributes.position;
            if (!position) return;
            const copies = part instanceof InstancedMesh ? part.count : 1;
            for (let i = 0; i < copies; i++) {
                place.copy(part.matrixWorld);
                if (part instanceof InstancedMesh) {
                    part.getMatrixAt(i, copy);
                    place.multiply(copy);
                    if (copies > 200 && !isNear(place)) continue;
                }
                for (let n = 0; n < (index?.count ?? position.count); n += 3) {
                    corners.forEach((corner, k) => {
                        const at = index ? index.getX(n + k) : n + k;
                        corner.fromBufferAttribute(position, at).applyMatrix4(place);
                    });
                    meet(name);
                }
            }
        });
    }

    it('is clear of everything solid wherever guests can see', { timeout: 60_000 }, () => {
        const random = createRandom(7);
        trace('landmarks', createLandmarks(RESORT, uniforms).object);
        trace('buildings', createBuildings(RESORT, uniforms, random));
        trace('bridges', createBridges(RESORT, uniforms));
        trace('embankment', createEmbankment(uniforms));
        trace('surroundings', createSurroundings(RESORT, uniforms).object);
        trace('fences', createFences(RESORT, uniforms));
        trace('streets', createStreets(RESORT, uniforms));
        trace('planting', createPlanting(RESORT, uniforms, random).object);
        expect([...found]).toEqual([]);
    });
});
