import { DoubleSide, Mesh, MeshBasicMaterial, Vector2, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import { createBridges } from '../page/scene/bridges';
import { buildingMesh } from '../page/scene/building-mesh';
import { TOWN_TREE } from '../page/scene/decor/places';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { createProps } from '../page/scene/props';
import { createRandom } from '../page/scene/random';
import {
    CAR_LANE,
    placeOn,
    RAILS,
    shareAt,
    STREET_VEHICLES,
    vehiclesRunAt,
    type StreetVehicle,
} from '../page/scene/street-route';
import { buildFleet } from '../page/scene/street-fleet';
import { createStreetVehicles } from '../page/scene/street-vehicles';
import { toGeometry } from '../page/scene/triangle-list';
import { RESORT } from './map-fixture';
import { sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();

// Points all along both sides of a vehicle
function sides(vehicle: StreetVehicle, time: number): Vector2[] {
    const share = shareAt(vehicle, time);
    return [-1, -0.5, 0, 0.5, 1].flatMap((along) => {
        const { at, ahead } = placeOn(vehicle, share, (along * vehicle.length) / 2, 0.1);
        return [-1, 1].map(
            (side) =>
                new Vector2(
                    at.x - (ahead.z * side * vehicle.width) / 2,
                    at.z + (ahead.x * side * vehicle.width) / 2,
                ),
        );
    });
}

describe("Main Street's vehicles", () => {
    it('never touch one another', () => {
        let closest = 9;
        for (let time = 0; time < 2100; time += 0.5) {
            const all = STREET_VEHICLES.map((vehicle) => sides(vehicle, time));
            all.forEach((one, i) =>
                all.slice(i + 1).forEach((other) => {
                    for (const a of one)
                        for (const b of other) closest = Math.min(closest, a.distanceTo(b));
                }),
            );
        }
        expect(closest).toBeGreaterThan(0.03);
    });

    it('drive through nothing that is drawn', () => {
        const mapped = new Mesh(
            toGeometry(buildingMesh(RESORT, createRandom(3))),
            new MeshBasicMaterial({ side: DoubleSide }),
        );
        const scenery = sceneryOf(
            createLandmarks(RESORT, uniforms).solid,
            createProps(RESORT, uniforms),
            mapped,
            createBridges(RESORT, uniforms),
        );
        const struck = STREET_VEHICLES.flatMap((vehicle) =>
            Array.from({ length: 500 }, (_, i) => i / 500).flatMap((share) => {
                const { at, ahead } = placeOn(vehicle, share, 0, 0.1);
                const { x, z } = at;
                at.y = 0.06 + vehicle.high / 2;
                const size = new Vector3(vehicle.width, vehicle.high, 0.1);
                const hit = strikes(scenery, at, ahead, size);
                return hit ? [`${vehicle.name} ${x.toFixed(2)},${z.toFixed(2)}`] : [];
            }),
        );
        expect(struck).toEqual([]);
    });

    it('drive round the bed of the Christmas tree', () => {
        for (const curve of [RAILS, CAR_LANE]) {
            for (const { x, z } of curve.getSpacedPoints(400)) {
                const gap = Math.hypot(x - TOWN_TREE.x, z - TOWN_TREE.z);
                expect(gap).toBeGreaterThan(TOWN_TREE.radius + 0.14);
            }
        }
    });

    it('keep to the right of the street', () => {
        const lanes = CAR_LANE.getSpacedPoints(600).map(({ x, z }, i) => {
            return { x, z, north: CAR_LANE.getTangentAt(i / 600).z < 0 };
        });
        const street = lanes.filter(({ z }) => z < -18 && z > -28);
        expect(street.length).toBeGreaterThan(100);
        expect(street.every(({ x, north }) => (north ? x > 0.6 : x < 0.2))).toBe(true);
    });

    it('stop at the station and in front of the castle', () => {
        for (const vehicle of STREET_VEHICLES) {
            const still = new Set<string>();
            for (let time = 0; time < vehicle.seconds; time += 1) {
                const [now, next] = [time, time + 1].map((at) => shareAt(vehicle, at));
                if (now === next)
                    still.add(vehicle.curve.getPointAt(now ?? 0).z < -30 ? 'hub' : 'town');
            }
            expect([...still].sort(), vehicle.name).toEqual(['hub', 'town']);
        }
    });

    it('run from eight in the morning until three in the afternoon', () => {
        expect(vehiclesRunAt(Date.parse('2026-12-27T07:59:00-08:00'))).toBe(false);
        expect(vehiclesRunAt(Date.parse('2026-12-27T08:00:00-08:00'))).toBe(true);
        expect(vehiclesRunAt(Date.parse('2026-07-01T14:59:00-07:00'))).toBe(true);
        expect(vehiclesRunAt(Date.parse('2026-07-01T15:00:00-07:00'))).toBe(false);
        expect(vehiclesRunAt(Date.parse('2026-12-27T00:10:00-08:00'))).toBe(false);
    });
});

describe('the vehicles that the page draws', () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve));

    it('are away until they run, and stand where guests are told to step aside', async () => {
        const onArrive = vi.fn();
        const { object, places, move } = createStreetVehicles(
            uniforms,
            onArrive,
            async () => buildFleet,
        );
        move(0, 1, false);
        await settle();
        expect(object.children).toHaveLength(0);
        move(0, 1, true);
        await settle();
        expect(onArrive).toHaveBeenCalledOnce();
        move(0, 1, true);
        expect(object.visible).toBe(true);
        const [, omnibus] = object.children;
        expect(omnibus?.position.x).toBeCloseTo(places[1]?.x ?? 0, 1);
        expect(omnibus?.position.z).toBeCloseTo(places[1]?.y ?? 0, 1);
        expect(omnibus?.scale.x).toBe(1);
        move(1, 0.4, false);
        expect(object.visible).toBe(true);
        move(2, 1, false);
        expect(object.visible).toBe(false);
        expect(places.every(({ y }) => y > 1000)).toBe(true);
    });

    it('are asked for again a minute after a download that failed', async () => {
        const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const now = vi.spyOn(performance, 'now').mockReturnValue(0);
        const load = vi.fn(async () => Promise.reject(new Error('offline')));
        const { move } = createStreetVehicles(uniforms, undefined, load);
        move(0, 1, true);
        await settle();
        move(1, 1, true);
        expect(load).toHaveBeenCalledTimes(1);
        now.mockReturnValue(61_000);
        move(2, 1, true);
        expect(load).toHaveBeenCalledTimes(2);
        await settle();
        now.mockRestore();
        warned.mockRestore();
    });

    it('add nothing once the park has gone', async () => {
        const { object, move, stop } = createStreetVehicles(
            uniforms,
            undefined,
            async () => buildFleet,
        );
        move(0, 1, true);
        stop();
        await settle();
        expect(object.children).toHaveLength(0);
    });
});
