import {
    Box3,
    DoubleSide,
    MathUtils,
    Mesh,
    MeshBasicMaterial,
    Object3D,
    Vector2,
    Vector3,
    Vector4,
} from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { createBridges } from '../page/scene/bridges';
import { buildingMesh } from '../page/scene/building-mesh';
import { buildingParts } from '../page/scene/buildings';
import { dressForHalloween } from '../page/scene/decor/halloween';
import { TOWN_TREE } from '../page/scene/decor/places';
import { dressForWinter } from '../page/scene/decor/winter';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { plants } from '../page/scene/plants';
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
import { FADES_AT, MOVES_AT, ROOMS } from '../page/scene/step-aside';
import { createStreetVehicles } from '../page/scene/street-vehicles';
import { toGeometry } from '../page/scene/triangle-list';
import { SQUARE_TREES } from '../page/scene/town-square';
import { RESORT } from './map-fixture';
import { plantedOnPage } from './page-planting';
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

    it.each([7, 1, 2, 3])(
        'have no tree in their way round the hub, however the dice of plants %i fall',
        (seed) => {
            const spread = { round: 0.6, shrub: 0.6, conifer: 0.32, palm: 0 };
            const near = plants(RESORT, createRandom(seed)).filter(
                ({ x, z }) => x > -4 && x < 5 && z > -37 && z < -29,
            );
            const struck = STREET_VEHICLES.flatMap(({ curve, width }) =>
                curve
                    .getSpacedPoints(500)
                    .flatMap((at) =>
                        near.filter(
                            ({ kind, x, z, size }) =>
                                Math.hypot(at.x - x, at.z - z) <
                                Math.max(spread[kind] * size, 0.04) + width / 2,
                        ),
                    ),
            );
            expect([...new Set(struck.map(({ kind, x, z }) => `${kind} ${x},${z}`))]).toEqual([]);
        },
    );

    it('pass beside the crowns of Town Square’s trees', () => {
        const brushed = SQUARE_TREES.filter(([x, z, size]) =>
            STREET_VEHICLES.some(({ curve, width }) =>
                curve
                    .getSpacedPoints(500)
                    .some((at) => Math.hypot(at.x - x, at.z - z) < 0.66 * size + width / 2),
            ),
        );
        expect(brushed).toEqual([]);
    });

    it('drive through nothing that is drawn', async () => {
        const mapped = new Mesh(
            toGeometry(buildingMesh(RESORT, createRandom(3))),
            new MeshBasicMaterial({ side: DoubleSide }),
        );
        const near = (x: number, z: number) => x > -4 && x < 5 && z > -37 && z < -10;
        const parts = buildingParts(RESORT, uniforms, createRandom(3)).map((build) => build());
        const solid = [
            ...parts,
            createLandmarks(RESORT, uniforms).solid,
            createProps(RESORT, uniforms),
            mapped,
            createBridges(RESORT, uniforms),
        ];
        const site = { map: RESORT, uniforms, sources: solid };
        const scenery = sceneryOf(
            ...solid,
            ...plantedOnPage(RESORT, false, near),
            ...plantedOnPage(RESORT, true, near),
            await dressForWinter(site),
            dressForHalloween(site),
        );
        const { bodies } = buildFleet(uniforms);
        const struck = STREET_VEHICLES.flatMap((vehicle, i) => {
            const box = new Box3().setFromObject(bodies[i] ?? new Object3D());
            const [size, middle] = [box.getSize(new Vector3()), box.getCenter(new Vector3())];
            // Clear of the rails and kerbs that lie on the road
            size.y -= 0.06;
            return Array.from({ length: 350 }, (_, k) => k / 350).flatMap((share) => {
                const { at, ahead } = placeOn(vehicle, share, 0, vehicle.length * 0.4);
                const { x, z } = at;
                at.addScaledVector(ahead, middle.z).setY(middle.y + 0.03);
                const hit = strikes(scenery, at, ahead, size);
                return hit ? [`${vehicle.name} ${x.toFixed(2)},${z.toFixed(2)}`] : [];
            });
        });
        expect(struck).toEqual([]);
    }, 40_000);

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

    it('are never asked for twice at once, however slow the download is', () => {
        const now = vi.spyOn(performance, 'now').mockReturnValue(0);
        const load = vi.fn(() => new Promise<typeof buildFleet>(() => undefined));
        const { move } = createStreetVehicles(uniforms, undefined, load);
        move(0, 1, true);
        now.mockReturnValue(200_000);
        move(1, 1, true);
        expect(load).toHaveBeenCalledOnce();
        now.mockRestore();
    });

    it('leave no shadow behind, because shadows are drawn less often than they move', () => {
        const { bodies, horse } = buildFleet(uniforms);
        const casting: string[] = [];
        for (const piece of [...bodies, horse.object])
            piece.traverse((part) => {
                if (part.castShadow) casting.push(part.type);
            });
        expect(casting).toEqual([]);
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

describe('guests on Main Street', () => {
    // The same sums as the shader, which no test can run.
    function stepAside(x: number, z: number, vehicles: readonly Vector4[]) {
        const at = new Vector2(x, z);
        let size = 1;
        const smooth = (low: number, high: number, value: number) =>
            MathUtils.smoothstep(value, low, high);
        const seenFrom = (vehicle: Vector4) => {
            const ahead = new Vector2(vehicle.z, vehicle.w);
            const from = at.clone().sub(new Vector2(vehicle.x, vehicle.y));
            const right = new Vector2(-ahead.y, ahead.x);
            return { right, across: from.dot(right), away: Math.abs(from.dot(ahead)) };
        };
        vehicles.forEach((vehicle, i) => {
            const { half, room } = ROOMS[i] ?? { half: 0, room: 1 };
            const { right, across, away } = seenFrom(vehicle);
            const fading = 1 - smooth(half + MOVES_AT, half + FADES_AT, away);
            const moving = 1 - smooth(half, half + MOVES_AT, away);
            size *= 1 - fading * (1 - smooth(0.02, 0.3, Math.abs(across) / room));
            const out = Math.max(room - Math.abs(across), 0) * moving * (across < 0 ? -1 : 1);
            at.add(right.multiplyScalar(out));
        });
        vehicles.forEach((vehicle, i) => {
            const { half, room } = ROOMS[i] ?? { half: 0, room: 1 };
            const { across, away } = seenFrom(vehicle);
            const inside = 1 - smooth(half - 0.02, half + 0.04, away);
            size *= 1 - inside * (1 - smooth(0.55, 0.9, Math.abs(across) / room));
        });
        return { at, size };
    }

    const crossings = Array.from({ length: 40 }, (_, i) => -17 - i * 0.25);
    const { places, move } = createStreetVehicles(uniforms, undefined, async () => buildFleet);
    beforeAll(async () => {
        move(0, 1, true);
        await new Promise((resolve) => setTimeout(resolve));
    });

    it('step aside without a jump that anyone could see', () => {
        let furthest = 0;
        for (const z of crossings) {
            let before = stepAside(-0.15, z, places);
            for (let frame = 0; frame < 900; frame++) {
                // Across the street at a walk, thirty frames a second
                move(frame / 30 + z * 20 + 1000, 1, true);
                const now = stepAside(-0.15 + (frame / 900) * 1.1, z, places);
                if (Math.min(now.size, before.size) > 0.25)
                    furthest = Math.max(furthest, now.at.distanceTo(before.at));
                before = now;
            }
        }
        expect(furthest).toBeLessThan(0.035);
    });

    it('are never seen inside a vehicle', () => {
        const inside: string[] = [];
        for (let time = 0; time < 2100; time += 1.7) {
            move(time, 1, true);
            for (const z of crossings) {
                for (let x = -0.1; x < 0.9; x += 0.1) {
                    const { at, size } = stepAside(x, z, places);
                    if (size < 0.3) continue;
                    STREET_VEHICLES.forEach(({ length, width, name }, i) => {
                        const { x: vx = 0, y: vz = 0, z: ax = 0, w: az = 1 } = places[i] ?? {};
                        const from = at.clone().sub(new Vector2(vx, vz));
                        const along = Math.abs(from.dot(new Vector2(ax, az)));
                        const across = Math.abs(from.dot(new Vector2(-az, ax)));
                        if (along < length / 2 && across < width / 2) inside.push(name);
                    });
                }
            }
        }
        expect(inside).toEqual([]);
    });
});
