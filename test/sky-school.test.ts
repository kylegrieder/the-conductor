import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { rideOf } from '../page/ride-alongs';
import { RIDES } from '../shared/rides';
import { createUniforms } from '../page/scene/materials';
import { pierCoasters } from '../page/scene/pier-coaster';
import { freshPose, ridePath } from '../page/scene/ride-path';
import { SKY_CARS, skyAlong, skyCircuit } from '../page/scene/sky-school-cars';
import { createTracks } from '../page/scene/tracks';
import { RESORT } from './map-fixture';

const LAP = 60;
const LONG = 0.27;
const rail = pierCoasters(RESORT).sky.getSpacedPoints(3000);

function boarded() {
    const tracks = createTracks(RESORT, createUniforms());
    tracks.object.updateMatrixWorld(true);
    const partOf = (name: string) => {
        const part = tracks.object.getObjectByName(name);
        if (!(part instanceof InstancedMesh)) throw new Error(`No ${name}`);
        return part;
    };
    const cars = partOf('sky school cars');
    const placesOf = (part: InstancedMesh) =>
        Array.from({ length: part.count }, (_, i) => {
            const place = new Matrix4();
            part.getMatrixAt(i, place);
            return place.premultiply(part.matrixWorld);
        });
    return {
        ...tracks,
        riders: () => placesOf(partOf('sky school riders')),
        cars(seconds?: number) {
            if (seconds !== undefined) tracks.move(seconds);
            return placesOf(cars).map((place) => ({
                at: new Vector3().setFromMatrixPosition(place),
                nose: new Vector3(1, 0, 0).transformDirection(place),
            }));
        },
    };
}
const nearestTwo = (places: readonly { at: Vector3 }[]) =>
    Math.min(...places.flatMap((a, i) => places.slice(i + 1).map((b) => a.at.distanceTo(b.at))));
const offRail = (at: Vector3) => Math.min(...rail.map((stop) => stop.distanceTo(at)));
const times = Array.from({ length: LAP * 4 }, (_, i) => i / 4);

describe("the cars of Goofy's Sky School", () => {
    const ride = boarded();

    it('run one by one, seven at a time', () => {
        expect(ride.cars(0)).toHaveLength(7);
        const circuit = skyCircuit(RESORT);
        for (const at of times) {
            // Where the track crosses over itself, one car may be right above another
            expect(nearestTwo(ride.cars(at)), `at ${at}`).toBeGreaterThan(0.25);
            const along = Array.from({ length: SKY_CARS }, (_, i) => skyAlong(circuit, at, i));
            const gaps = along.map((here, i) => here - (along[i + 1] ?? here - 9));
            const last = (along[0] ?? 0) - (along.at(-1) ?? 0);
            expect(Math.min(...gaps, circuit.long - last)).toBeGreaterThan(LONG * 4);
        }
    });

    it('stay on the rails and face the way they go', () => {
        for (const seconds of times) {
            const after = ride.cars(seconds + 0.05);
            ride.cars(seconds).forEach(({ at, nose }, i) => {
                const ahead = (after[i]?.at ?? at).clone().sub(at);
                expect(offRail(at)).toBeLessThan(0.02);
                expect(ahead.length()).toBeGreaterThan(0.01);
                expect(ahead.normalize().dot(nose), `${i} at ${seconds}`).toBeGreaterThan(0.9);
            });
        }
    });

    it('carry whoever rides along', () => {
        const path = ridePath('sky', RESORT);
        for (const seconds of times) {
            const { eye } = path.poseAt(seconds, freshPose());
            expect(ride.cars(seconds)[0]?.at.distanceTo(eye)).toBeLessThan(0.24);
        }
    });

    it('wait empty at the station while the ride is closed', () => {
        const id = RIDES.find(({ name }) => name === "Goofy's Sky School")?.id ?? '';
        const closed = boarded();
        closed.move(20);
        closed.show([{ id, kind: 'closed' }]);
        const waiting = closed.cars();
        expect(nearestTwo(waiting)).toBeGreaterThan(LONG);
        for (const { at } of waiting) {
            expect(at.y).toBeLessThan(0.36);
            expect(at.x).toBeGreaterThan(-37.3);
            expect(offRail(at)).toBeLessThan(0.02);
        }
        expect(closed.riders().every((place) => place.determinant() === 0)).toBe(true);
        expect(closed.cars(45)).toEqual(waiting);
        closed.show([{ id, kind: 'open' }]);
        expect(closed.cars(46)).not.toEqual(waiting);
    });

    it('set off for whoever rides along while the ride is closed', () => {
        const id = RIDES.find(({ name }) => name === "Goofy's Sky School")?.id ?? '';
        const closed = boarded();
        closed.show([{ id, kind: 'closed' }]);
        const waiting = closed.cars(20);
        closed.board(rideOf('sky'));
        const { eye } = ridePath('sky', RESORT).poseAt(20, freshPose());
        expect(closed.cars(20)[0]?.at.distanceTo(eye)).toBeLessThan(0.24);
        closed.board(undefined);
        expect(closed.cars(21)).toEqual(waiting);
    });
});
