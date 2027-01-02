import { Box3, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { WATER } from '../page/scene/boat-course';
import { createBridges } from '../page/scene/bridges';
import { createBuildings } from '../page/scene/buildings';
import { createLandmarks } from '../page/scene/landmarks';
import { plants } from '../page/scene/plants';
import { createUniforms } from '../page/scene/materials';
import { createRandom } from '../page/scene/random';
import {
    berthOf,
    boatPlace,
    createRideBoats,
    FLEETS,
    UNDER_WAY,
    INDOORS,
    type Fleet,
    type Place,
} from '../page/scene/ride-boats';
import { createTracks } from '../page/scene/tracks';
import type { RideLook } from '../shared/park-now';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';
import { insideAny, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const model = createRideBoats(uniforms);
const scenery = sceneryOf(
    createLandmarks(RESORT, uniforms).object,
    createBuildings(RESORT, uniforms, createRandom(3)),
    createBridges(RESORT, uniforms),
    createTracks(RESORT, uniforms).object,
);
const inWater = insideAny(RESORT.water.map(({ outline }) => outline));
const onIsland = insideAny(RESORT.water.flatMap(({ holes }) => holes));
// Ponds that are mapped side by side leave a hair's breadth between them.
const SEAM = 0.025;
const wet = (x: number, z: number) =>
    !onIsland(x, z) &&
    [-SEAM, 0, SEAM].some((dx) => [-SEAM, 0, SEAM].some((dz) => inWater(x + dx, z + dz)));

const nearWater = (x: number, z: number) =>
    [-0.6, 0, 0.6].some((dx) => [-0.6, 0, 0.6].some((dz) => inWater(x + dx, z + dz)));

const meshes = model.object.children.filter((child) => child instanceof InstancedMesh);
// The whole of a boat, and only its hull.
function boxesOf(fleet: Fleet) {
    const [whole, hull, low] = [new Box3(), new Box3(), new Box3()];
    const corner = new Vector3();
    for (const { geometry } of meshes.filter(({ name }) => name === fleet.name)) {
        const position = geometry.getAttribute('position');
        for (let i = 0; i < position.count; i++) {
            corner.fromBufferAttribute(position, i);
            whole.expandByPoint(corner);
            if (corner.y < 0.1) hull.expandByPoint(corner);
            // Yards and sails pass well over the smaller boats
            if (corner.y < 0.45) low.expandByPoint(corner);
        }
    }
    return { fleet, whole, hull, low };
}
const BOATS = FLEETS.map(boxesOf);

const emptyPlace = (): Place => ({ at: new Vector3(), rotation: new Quaternion() });
function placeAt(fleet: Fleet, boat: number, seconds: number): Place {
    const place = emptyPlace();
    boatPlace(fleet, boat, seconds, place);
    return place;
}
const aheadOf = ({ rotation }: Place) => new Vector3(0, 0, 1).applyQuaternion(rotation);
const named = ({ x, y, z }: Vector3) => `${x.toFixed(2)},${z.toFixed(2)} up ${y.toFixed(2)}`;
// Whether any of a boat is out of sight already.
const indoors = (place: Place, reach: number) =>
    [-reach, 0, reach].some((ahead) => {
        const { x, z } = aheadOf(place).multiplyScalar(ahead).add(place.at);
        return INDOORS(x, z);
    });

// One boat of each fleet, a little further along each time, all the way round.
function lapOf(fleet: Fleet, step = 0.1): readonly Place[] {
    const { course } = fleet;
    const found: Place[] = [];
    let before = -1;
    for (let t = 0; t < course.lap; t += 0.2) {
        const along = course.alongAt(t);
        if (Math.abs(along - before) < step) continue;
        before = along;
        found.push(placeAt({ ...fleet, phase: 0, spin: 0 }, 0, t));
    }
    return found;
}
const LAPS = BOATS.map((boat) => ({ ...boat, lap: lapOf(boat.fleet) }));

const corners = ({ min, max }: Box3, share = 0.98): readonly Vector3[] => {
    const [wide, long] = [(max.x - min.x) / 2, (max.z - min.z) / 2];
    // Boats are narrower towards both ends.
    return [
        [0, 1],
        [0.9, 0.55],
        [1, 0],
        [0.9, -0.55],
        [0, -1],
        [-0.9, -0.55],
        [-1, 0],
        [-0.9, 0.55],
    ].map(([x = 0, z = 0]) => new Vector3(x * wide * share, 0, z * long * share));
};

describe('the ride boats', () => {
    it.each(LAPS)('keep $fleet.name on the water', ({ hull, lap }) => {
        const dry = lap
            .filter((place) => place.at.y < WATER && !indoors(place, hull.max.z))
            .filter(({ at, rotation }) =>
                corners(hull).some((corner) => {
                    const { x, z } = corner.applyQuaternion(rotation).add(at);
                    return !wet(x, z);
                }),
            );
        expect(dry.map(({ at }) => named(at)).join('; ')).toBe('');
    });

    it.each(LAPS)('run $fleet.name into nothing', ({ fleet, whole, lap }) => {
        const size = whole.getSize(new Vector3());
        // Hulls sit in the water, and a log ploughs into its pool
        const keel = fleet.name === 'logs' ? 0.1 : 0.06;
        size.y -= keel;
        // A round raft takes up less than the square about it
        if (fleet.spin) size.multiply(new Vector3(0.75, 1, 0.75));
        const struck = lap.filter((place) => {
            const middle = whole.getCenter(new Vector3()).setY(whole.min.y + keel + size.y / 2);
            middle.applyQuaternion(place.rotation).add(place.at);
            return !indoors(place, whole.max.z) && strikes(scenery, middle, place.rotation, size);
        });
        expect(struck.map(({ at }) => named(at)).join('; ')).toBe('');
    });

    it.each(LAPS)('point $fleet.name the way they travel', ({ fleet, lap }) => {
        if (fleet.facing !== undefined) return;
        const astray = lap.filter((place, i) => {
            const next = lap[(i + 1) % lap.length] ?? place;
            const way = next.at.clone().sub(place.at);
            return way.length() > 0.02 && way.normalize().dot(aheadOf(place)) < 0.8;
        });
        expect(astray.map(({ at }) => named(at)).join('; ')).toBe('');
    });

    it.each(LAPS)('move $fleet.name smoothly, and no faster than a drop would', ({ fleet }) => {
        const { course } = fleet;
        const gone = (t: number) => {
            const step = course.alongAt(t + 0.1) - course.alongAt(t);
            return step < -course.length / 2 ? step + course.length : step;
        };
        const steps = Array.from({ length: Math.ceil(course.lap * 10) }, (_, i) => gone(i / 10));
        expect(Math.min(...steps)).toBeGreaterThanOrEqual(-1e-4);
        expect(Math.max(...steps)).toBeLessThan(0.16);
        const jumps = steps.map((step, i) => Math.abs(step - (steps[i - 1] ?? step)));
        expect(Math.max(...jumps)).toBeLessThan(0.012);
    });

    it('have no tree or shrub growing in their way', () => {
        const afloat = LAPS.flatMap(({ low, lap }) =>
            lap
                .filter(({ at }) => at.y < WATER)
                .flatMap((place) =>
                    [-0.8, -0.4, 0, 0.4, 0.8].map((share) => {
                        const middle = aheadOf(place).multiplyScalar(share * low.max.z);
                        return { at: middle.add(place.at), half: low.max.x };
                    }),
                ),
        );
        const grown = plants(RESORT, createRandom(7)).filter(
            ({ x, z }) => wet(x, z) || nearWater(x, z),
        );
        const struck = grown.filter(({ kind, x, z, size }) => {
            const spread = kind === 'palm' ? 0.03 : (kind === 'conifer' ? 0.3 : 0.4) * size;
            return afloat.some(({ at, half }) => Math.hypot(at.x - x, at.z - z) < half + spread);
        });
        expect(struck).toEqual([]);
    });

    it.each(FLEETS.map((fleet) => [fleet.name, fleet] as const))(
        'are already under way when a visitor arrives: %s',
        (_, fleet) => {
            const [now, soon] = [emptyPlace(), emptyPlace()];
            const moved = [0, 1].slice(0, fleet.boats).map((boat) => {
                boatPlace(fleet, boat, UNDER_WAY, now);
                boatPlace(fleet, boat, UNDER_WAY + 10, soon);
                return now.at.distanceTo(soon.at);
            });
            expect(Math.max(...moved)).toBeGreaterThan(0.1);
        },
    );

    it('stop at their docks, except the rafts and logs that load on the move', () => {
        const waits = FLEETS.map(({ name, course }) => [name, course.wait] as const);
        for (const [name, wait] of waits) {
            if (/rafts|logs/.test(name)) expect([name, wait]).toEqual([name, 0]);
            else expect([name, wait > 5 && wait < 260]).toEqual([name, true]);
        }
    });
});

// The ground that each boat takes up, as its middle, its heading and half its size.
interface Berth {
    readonly name: string;
    readonly place: Place;
    readonly half: Vector3;
}
const berthsAt = (seconds: number, idle: (fleet: Fleet) => boolean): readonly Berth[] =>
    BOATS.flatMap(({ fleet, low }) =>
        Array.from({ length: fleet.boats }, (_, boat) => {
            const place = emptyPlace();
            if (idle(fleet)) berthOf(fleet, boat, place);
            else boatPlace(fleet, boat, seconds, place);
            const half = low.getSize(new Vector3()).multiplyScalar(0.5);
            return { name: `${fleet.name} ${boat}`, place, half };
        }),
    );
const SIDE = new Vector3(1, 0, 0);
function overlap(a: Berth, b: Berth): boolean {
    const between = b.place.at.clone().sub(a.place.at);
    // One river runs over another at the aqueduct
    if (Math.abs(between.y) > 0.25 || between.length() > a.half.z + b.half.z + 0.6) return false;
    const axes = [a, b].map(({ place, half }) => {
        const side = SIDE.clone().applyQuaternion(place.rotation).setY(0).normalize();
        return { side, long: aheadOf(place).setY(0).normalize(), half };
    });
    return axes
        .flatMap(({ side, long }) => [side, long])
        .every((axis) => {
            const reach = axes.reduce(
                (sum, { side, long, half }) =>
                    sum + Math.abs(side.dot(axis)) * half.x + Math.abs(long.dot(axis)) * half.z,
                0,
            );
            return Math.abs(between.dot(axis)) < reach;
        });
}
function meetings(berths: readonly Berth[]): readonly string[] {
    return berths.flatMap((a, i) =>
        berths
            .slice(i + 1)
            .filter((b) => overlap(a, b))
            .map((b) => `${a.name} and ${b.name} at ${named(a.place.at)}`),
    );
}
const LONGEST = Math.max(...FLEETS.map(({ course }) => course.lap));
const EVERY_SECOND = Array.from({ length: LONGEST }, (_, i) => i);

describe('the boats that share a river', () => {
    it('never touch one another', () => {
        const met = EVERY_SECOND.flatMap((t) => meetings(berthsAt(t, () => false)));
        expect([...new Set(met.map((text) => text.split(' at')[0]))]).toEqual([]);
    });

    it('lie side by side at rest, out of the way of the rides that still run', () => {
        expect(meetings(berthsAt(0, () => true))).toEqual([]);
        const met = [...new Set(FLEETS.map(({ ride }) => ride))].flatMap((ride) =>
            EVERY_SECOND.filter((t) => t % 3 === 0).flatMap((t) =>
                meetings(berthsAt(t, (fleet) => fleet.ride === ride)),
            ),
        );
        expect([...new Set(met.map((text) => text.split(' at')[0]))]).toEqual([]);
    });
});

describe('the model of the boats', () => {
    const matrices = () => meshes.map(({ instanceMatrix }) => [...instanceMatrix.array]);

    it('belongs to rides that the site knows', () => {
        const known = new Set(RIDES.map(({ name }) => name));
        expect(FLEETS.filter(({ ride }) => !known.has(ride))).toEqual([]);
    });

    it('costs few draw calls and triangles', () => {
        expect(meshes.length).toBeLessThanOrEqual(17);
        const triangles = meshes.reduce(
            (sum, { geometry, count }) => sum + ((geometry.index?.count ?? 0) / 3) * count,
            0,
        );
        expect(triangles).toBeLessThan(25_000);
    });

    it('moves only with the clock, and rests at the dock while a ride is closed', () => {
        model.move(40);
        const before = matrices();
        model.move(40);
        expect(matrices()).toEqual(before);
        model.move(47);
        expect(matrices()).not.toEqual(before);
        const id = RIDES.find(({ name }) => name === 'Jungle Cruise')?.id ?? '';
        model.show([{ id, kind: 'closed' } as RideLook]);
        const jungle = () =>
            meshes
                .filter(({ name }) => name === 'launches')
                .map(({ instanceMatrix }) => [...instanceMatrix.array]);
        const resting = jungle();
        model.move(60);
        expect(jungle()).toEqual(resting);
        model.show([]);
        expect(jungle()).not.toEqual(resting);
    });
});

describe('riding along on a boat', () => {
    const river = RIDES.find(({ name }) => name === 'Mark Twain Riverboat')?.id ?? '';
    const spotOf = (boats: ReturnType<typeof createRideBoats>) => {
        const ship = boats.object.getObjectByName('Mark Twain');
        if (!(ship instanceof InstancedMesh)) throw new Error('The ship is missing');
        const matrix = new Matrix4();
        ship.getMatrixAt(0, matrix);
        return new Vector3().setFromMatrixPosition(matrix);
    };

    it.each(['while the ride is closed', 'during Fantasmic!'])('keeps it sailing %s', (when) => {
        const boats = createRideBoats(createUniforms());
        boats.move(60);
        const sailing = spotOf(boats);
        if (when === 'during Fantasmic!') boats.stage(5);
        else boats.show([{ id: river, kind: 'closed' } as unknown as RideLook]);
        expect(spotOf(boats).distanceTo(sailing)).toBeGreaterThan(0.5);
        boats.board(river);
        boats.move(60);
        expect(spotOf(boats).distanceTo(sailing)).toBeLessThan(1e-6);
        boats.board(undefined);
        expect(spotOf(boats).distanceTo(sailing)).toBeGreaterThan(0.5);
    });
});
