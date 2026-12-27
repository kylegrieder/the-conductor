import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { createBuildings } from '../page/scene/buildings';
import { buildingMesh } from '../page/scene/building-mesh';
import { BALCONY, HEADQUARTERS, ROOF_DECK } from '../page/scene/campus-headquarters';
import { LATTICE } from '../page/scene/campus-works';
import { DOOR_PILE, WAY_IN, WAYS_IN } from '../page/scene/door-pile';
import { SHAFT, TOWER } from '../page/scene/guardians-tower';
import { footings } from '../page/scene/footings';
import { ARCHES } from '../page/scene/hollywood-arch';
import { onHollywood } from '../page/scene/hollywood-ground';
import { createHollywood, hollywoodFootprints } from '../page/scene/hollywood-land';
import { THEATER } from '../page/scene/hollywood-signs';
import { FRONT, SKY_WALL } from '../page/scene/hyperion-theater';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { createMonorail } from '../page/scene/monorail';
import { BEAM_HEIGHT, monorailCurve } from '../page/scene/monorail-line';
import { placed, points, segments } from '../page/scene/outline';
import { createRandom } from '../page/scene/random';
import { GATEWAY } from '../page/scene/stone-court';
import { STREET_TREES } from '../page/scene/street-trees';
import { toGeometry } from '../page/scene/triangle-list';
import { TROLLEY, TROLLEY_CURVE, WIRE_HEIGHT } from '../page/scene/trolley-line';
import { GANTRY } from '../page/scene/web-workshop';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';
import { plantedOnPage } from './page-planting';
import { insideAny, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();
const land = createHollywood(uniforms);
land.updateMatrixWorld(true);
const models = sceneryOf(land);
const FORWARD = new Vector3(0, 0, 1);
const DOWN = new Vector3(0, -1, 0);
const round = ({ x, y, z }: Vector3) => [x, y, z].map((n) => +n.toFixed(2)).join();

interface Seat {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
}
const FLAT = { x: 0, z: 0, turn: 0 } as const;
// A small box at a spot of a model's own, to ask whether anything is drawn there.
function drawnAt(seat: Seat, [x, y, z]: readonly [number, number, number], size = 0.02): boolean {
    const [ax = 0, az = 0] = placed(seat, [[x, z]]);
    return strikes(models, new Vector3(ax, y, az), FORWARD, new Vector3(size, size, size));
}
const topAt = (seat: Seat, x: number, z: number): number => {
    const [ax = 0, az = 0] = placed(seat, [[x, z]]);
    return new Raycaster(new Vector3(ax, 9, az), DOWN).intersectObject(land)[0]?.point.y ?? 0;
};
// Room for a guest to walk through the middle of an opening.
function opens(seat: Seat, x: number, high: number): boolean {
    const [ax = 0, az = 0] = placed(seat, [[x, 0]]);
    const ahead = new Vector3(Math.sin(seat.turn), 0, Math.cos(seat.turn));
    const at = new Vector3(ax, high / 2 + 0.03, az);
    return !strikes(models, at, ahead, new Vector3(0.2, high, 0.4));
}

describe('the models of Hollywood Land and Avengers Campus', () => {
    it('cost one draw call and no more than forty thousand triangles', () => {
        const count = land.geometry.index?.count ?? land.geometry.getAttribute('position').count;
        expect(count / 3).toBeLessThan(40_000);
        expect(Array.isArray(land.material)).toBe(false);
    });

    it('have no plain building poking through them', () => {
        const near = RESORT.buildings.filter(({ outline }) =>
            points(outline).some(({ x, y }) => onHollywood(x, y)),
        );
        expect(near.length).toBeGreaterThan(5);
        const footprints = insideAny(hollywoodFootprints());
        const poking = near.flatMap(({ outline }) =>
            segments([...outline, ...outline.slice(0, 2)]).flatMap(([a, b]) =>
                Array.from({ length: 12 }, (_, i) => a.clone().lerp(b, i / 12))
                    .filter(({ x, y }) => footprints(x, y))
                    .map(({ x, y }) => [+x.toFixed(2), +y.toFixed(2)]),
            ),
        );
        expect(poking).toEqual([]);
    });

    it('make the ride tower 55 metres tall, and the tallest thing in either land', () => {
        const box = new Box3().setFromObject(land);
        expect(box.max.y).toBeCloseTo(5.5, 2);
        const others = RESORT.buildings.filter(({ outline }) =>
            points(outline).some(({ x, y }) => onHollywood(x, y)),
        );
        expect(Math.max(...others.map(({ height }) => height * 1.25))).toBeLessThan(3);
        expect(topAt(TOWER, 0, 0.4)).toBeGreaterThan(5);
        expect(topAt(TOWER, 0, 0.4)).toBeLessThan(5.2);
    });

    it('raise the shaft of the tower, nearly as wide as its base, through most of its height', () => {
        const wide = (y: number, z: number) => {
            const xs = Array.from({ length: 61 }, (_, i) => (i - 30) * 0.1);
            const met = xs.filter((x) => topAt(TOWER, x, z) > y);
            return Math.max(...met) - Math.min(...met);
        };
        expect(wide(1.5, 0.2)).toBeGreaterThan(wide(1, 1.9) * 0.8);
        // The halls in front reach a little over a third of the way up
        expect(topAt(TOWER, 0.9, 1.7)).toBeGreaterThan(1.8);
        expect(topAt(TOWER, 0.9, 1.7)).toBeLessThan(5.5 * 0.42);
        for (const y of [1.6, 2.4, 3.4]) {
            expect(drawnAt(TOWER, [SHAFT.half, y, 0.5], 0.08)).toBe(true);
            expect(drawnAt(TOWER, [-SHAFT.half, y, 0.5], 0.08)).toBe(true);
        }
    });

    it('hang a pod out from both sides of the tower near its top', () => {
        for (const side of [-1, 1]) {
            const top = topAt(TOWER, side * (SHAFT.half + 0.3), 0.2);
            expect(top).toBeGreaterThan(4.3);
            expect(top).toBeLessThan(SHAFT.high);
        }
        expect(drawnAt(TOWER, [SHAFT.half + 0.3, 3, 0.2], 0.05)).toBe(false);
    });

    it('colour the tower in bronze, rust, blue and gold, with nothing green', () => {
        const [position, colour] = ['position', 'color'].map((n) => land.geometry.getAttribute(n));
        if (!position || !colour) throw new Error('The land has no colours');
        const near = Array.from({ length: position.count }, (_, i) => i).filter(
            (i) =>
                Math.hypot(position.getX(i) - TOWER.x, position.getZ(i) - TOWER.z) < 2.6 &&
                position.getY(i) > 1.5,
        );
        const green = near.filter(
            (i) => colour.getY(i) > colour.getX(i) * 1.05 && colour.getY(i) > colour.getZ(i) * 1.05,
        );
        expect(near.length).toBeGreaterThan(500);
        expect(green).toEqual([]);
    });

    it('pile the doors to an uneven top edge', () => {
        const { west, east, back } = DOOR_PILE;
        const tops = Array.from({ length: 40 }, (_, i) =>
            topAt(FLAT, west + 0.1 + (i / 39) * (east - west - 0.2), back + 0.12),
        );
        expect(Math.max(...tops)).toBeGreaterThan(1.25);
        expect(Math.max(...tops) - Math.min(...tops)).toBeGreaterThan(0.2);
    });

    it('park a broad jet with its nose over the edge of the headquarters roof', () => {
        expect(topAt(HEADQUARTERS, 0, 0.38)).toBeGreaterThan(ROOF_DECK);
        for (const x of [-0.75, 0.75])
            expect(topAt(HEADQUARTERS, x, -0.8)).toBeGreaterThan(ROOF_DECK + 0.05);
    });

    it('join every arch and beam to both of its supports, with headroom below', () => {
        for (const arch of ARCHES) {
            for (const side of [-1, 1]) {
                const edge = side * (arch.half - 0.076);
                expect(drawnAt(arch, [edge, 0.6, 0], 0.03)).toBe(true);
                expect(drawnAt(arch, [side * arch.half, 0.3, 0], 0.17)).toBe(true);
            }
            expect(drawnAt(arch, [0, 0.68, 0], 0.04)).toBe(true);
            expect(opens(arch, 0, 0.44)).toBe(true);
        }
        for (const side of [-1, 1]) {
            expect(drawnAt(GANTRY, [side * GANTRY.half, 0.5, 0], 0.08)).toBe(true);
            expect(drawnAt(GANTRY, [side * GANTRY.half, GANTRY.low, 0], 0.05)).toBe(true);
            expect(drawnAt(GATEWAY_SEAT, [side * (GATEWAY.half + 0.08), 0.3, 0], 0.2)).toBe(true);
        }
        expect(opens(GANTRY, 0, 0.42)).toBe(true);
        expect(opens(GATEWAY_SEAT, 0, 0.42)).toBe(true);
        for (const x of WAYS_IN) {
            expect(opens({ x, z: DOOR_PILE.front - 0.02, turn: 0 }, 0, WAY_IN.high - 0.05)).toBe(
                true,
            );
        }
    });

    it('stand the balcony on its piers and the aeroplane on the roof', () => {
        const { floor, front } = BALCONY;
        expect(topAt(HEADQUARTERS, 0.6, front - 0.06)).toBeCloseTo(floor, 3);
        for (const x of [-0.86, 0.86])
            expect(drawnAt(HEADQUARTERS, [x, 0.25, 0.19], 0.06)).toBe(true);
        expect(drawnAt(HEADQUARTERS, [0.6, 0.3, 0.2], 0.1)).toBe(false);
        // Its wheels: just above the deck there is something, and its body is higher
        expect(drawnAt(HEADQUARTERS, [0, ROOF_DECK + 0.02, -0.22], 0.03)).toBe(true);
        expect(topAt(HEADQUARTERS, 0, -0.55)).toBeGreaterThan(ROOF_DECK + 0.15);
        expect(topAt(HEADQUARTERS, 0, -0.55)).toBeLessThan(ROOF_DECK + 0.3);
    });

    it('leave the trains of the monorail room to pass', () => {
        const curve = monorailCurve(RESORT);
        curve.arcLengthDivisions = 4000;
        const [low, high] = [BEAM_HEIGHT - 0.08, BEAM_HEIGHT + 0.34];
        const size = new Vector3(0.4, high - low, 0.1);
        const stops = Array.from({ length: 3800 }, (_, i) => i / 3800).filter((share) => {
            const { x, z } = curve.getPointAt(share);
            return onHollywood(x, z);
        });
        const struck = stops.filter((share) => {
            const at = curve.getPointAt(share).setY((low + high) / 2);
            return strikes(models, at, curve.getTangentAt(share), size);
        });
        expect(stops.length).toBeGreaterThan(100);
        expect(struck.map((share) => round(curve.getPointAt(share)))).toEqual([]);
    });

    it('close the boulevard with the painted sky', () => {
        const ray = new Raycaster(new Vector3(12, 1.7, 16.1), new Vector3(1, 0, 0));
        const [wall] = ray.intersectObject(land);
        expect(wall?.point.x).toBeGreaterThan(SKY_WALL.x - 0.1);
        expect(wall?.point.x).toBeLessThan(SKY_WALL.x);
        expect(TROLLEY_CURVE.getPointAt(1).z).toBeGreaterThan(21);
    });

    it('raise the tall signs over the roofs on both sides of the boulevard', () => {
        const [blade, corner] = [topAt(FLAT, 5.69, 15.35), topAt(FLAT, 5.1, 14.6)];
        expect(blade).toBeGreaterThan(corner + 0.4);
        const [fin, roof] = [topAt(FLAT, 12.56, 17.3), topAt(FLAT, 12, 18.4)];
        expect(fin).toBeGreaterThan(roof + 0.6);
        expect(topAt(FLAT, THEATER.x, THEATER.z - 0.2)).toBeGreaterThan(1.6);
    });

    it('stand the front of the theatre above the painted sky and clear of it', () => {
        expect(topAt(FRONT, 0, -0.05)).toBeGreaterThan(SKY_WALL.high + 0.1);
        for (const x of [-0.4, 0, 0.4]) expect(topAt(FRONT, x, -0.32)).toBe(0);
    });

    it('leave the building site open to the sky under its frames', () => {
        const { west, east, north, south, top } = LATTICE;
        const spots = Array.from({ length: 150 }, (_, i) => [
            west + ((i % 15) + 0.4) * ((east - west) / 15),
            north + (Math.floor(i / 15) + 0.5) * ((south - north) / 10),
        ]).map(([x = 0, z = 0]) => topAt(FLAT, x, z));
        expect(spots.filter((y) => y === 0).length).toBeGreaterThan(90);
        expect(Math.max(...spots)).toBeLessThan(top + 0.05);
        for (const x of [14.45, 16.9]) expect(drawnAt(FLAT, [x, 0.1, 35.8], 0.08)).toBe(true);
    });
});

const GATEWAY_SEAT: Seat = { x: GATEWAY.x, z: GATEWAY.z, turn: 0 };

describe('the ride markers of both lands', () => {
    const solids = createBuildings(RESORT, uniforms, createRandom(3));
    const heights = footings(RESORT, [solids]);
    it.each([
        ['Guardians', 5, 5.3],
        ['WEB SLINGERS', 0.7, 1.3],
        ['Monsters, Inc.', 0.6, 1.2],
        ['PhilharMagic', 0.6, 1.5],
    ])('stands the one of %s on its roof', (name, low, high) => {
        const id = RIDES.find((ride) => ride.name.includes(name))?.id ?? '';
        const height = heights.get(id) ?? -1;
        expect(height).toBeGreaterThan(low);
        expect(height).toBeLessThan(high);
    });
});

describe.each([
    ['a large screen', false],
    ['a phone', true],
] as const)('plants in both lands, on %s', (_, phone) => {
    const grown = plantedOnPage(RESORT, phone, onHollywood);
    // Shrubs are wider than they are tall, and may lean on what they grow beside
    const shapes = grown
        .filter(({ scale, name }) => name === 'palm' || scale.y > scale.x)
        .map((plant) => {
            plant.geometry.computeBoundingBox();
            const box = (plant.geometry.boundingBox ?? new Box3()).clone();
            const palm = plant.name === 'palm';
            // Only the fronds of a palm spread, and the middle of any other crown
            if (palm) box.min.y = 1.05;
            const size = box.getSize(new Vector3()).multiply(plant.scale);
            const at = box.getCenter(new Vector3()).multiply(plant.scale).add(plant.position);
            return { at, size: size.multiplyScalar(palm ? 0.8 : 0.6) };
        });

    it('grow nowhere inside a model', () => {
        const inside = insideAny(landFootprints(RESORT));
        expect(grown.length).toBeGreaterThan(80);
        expect(
            grown.filter(({ position: { x, z } }) => inside(x, z)).map((p) => round(p.position)),
        ).toEqual([]);
    });

    it('keep their crowns out of the models and the beam of the monorail', () => {
        const beam = sceneryOf(createMonorail(RESORT, uniforms).object);
        const struck = shapes.filter(
            ({ at, size }) =>
                strikes(models, at, FORWARD, size) || strikes(beam, at, FORWARD, size),
        );
        expect(struck.map(({ at }) => round(at))).toEqual([]);
    });

    it('leave the trolley room to pass', () => {
        const leaves = sceneryOf(...grown);
        const high = WIRE_HEIGHT + 0.03;
        const size = new Vector3(TROLLEY.width, high, 0.1);
        const brushed = Array.from({ length: 200 }, (__, i) => 0.5 + i / 400).filter((share) => {
            const at = TROLLEY_CURVE.getPointAt(share).setY(high / 2 + 0.02);
            return strikes(leaves, at, TROLLEY_CURVE.getTangentAt(share), size);
        });
        expect(brushed.map((share) => round(TROLLEY_CURVE.getPointAt(share)))).toEqual([]);
    });

    it('line the boulevard with palms', () => {
        const palms = STREET_TREES.filter(({ x, kind }) => kind === 'palm' && x > 6);
        expect(palms.length).toBeGreaterThan(5);
        const missing = palms.filter(
            ({ x, z }) =>
                !grown.some(
                    ({ name, position }) =>
                        name === 'palm' && Math.hypot(position.x - x, position.z - z) < 0.01,
                ),
        );
        expect(missing).toEqual([]);
    });
});

describe('the trolley on Hollywood Boulevard', () => {
    it('passes nothing that stands in its way', () => {
        const scenery = sceneryOf(
            land,
            new Mesh(
                toGeometry(buildingMesh(RESORT, createRandom(3))),
                new MeshBasicMaterial({ side: DoubleSide }),
            ),
        );
        const size = new Vector3(TROLLEY.width + 0.02, WIRE_HEIGHT, TROLLEY.length);
        const struck = Array.from({ length: 120 }, (_, i) => 0.5 + i / 250).filter((share) => {
            const at = TROLLEY_CURVE.getPointAt(share).setY(WIRE_HEIGHT / 2 + 0.03);
            return strikes(scenery, at, TROLLEY_CURVE.getTangentAt(share), size);
        });
        expect(struck).toEqual([]);
    });
});
