import { describe, expect, it } from 'vitest';

import { WALL } from '../page/scene/architecture';
import { lightLevel, planLamplight } from '../page/scene/lamplight';
import { LAMPED } from '../page/scene/materials';
import { contains, extent, points, segments } from '../page/scene/outline';
import { addParkingStructures, DECKS, roofOf } from '../page/scene/parking-structures';
import { createPieces } from '../page/scene/pieces';
import { planLateLight } from '../page/scene/late-light';
import { streetLamps } from '../page/scene/street-furniture';
import { LANE } from '../page/scene/streets';
import { nearSegment } from '../page/scene/surrounding-spots';
import { townLamps } from '../page/scene/town-lamps';
import { homeLight, wallLamps } from '../page/scene/town-light';
import { createUniforms } from '../page/scene/materials';
import { createZones } from '../page/scene/zones';
import { RESORT } from './map-fixture';

type Spot = readonly [x: number, z: number];

const { surroundings, streets, parking } = RESORT;
const zones = createZones(RESORT);
const litLate = planLateLight(RESORT).at;
const plan = planLamplight(RESORT, zones);
const [outdoors, atHome] = [plan, homeLight(RESORT)].map(lightLevel);
const level = (x: number, z: number) => (outdoors?.(x, z) ?? 0) + (atHome?.(x, z) ?? 0);
const lamps = townLamps(RESORT, streetLamps(RESORT));
// As bright as the edge of a path under one lamp in the parks.
const LIT = 0.06;

const dark = (spots: readonly Spot[]) =>
    spots.filter((spot) => level(...spot) < LIT).map((spot) => spot.map((v) => v.toFixed(1)));
const along = (lines: readonly (readonly number[])[]): readonly Spot[] =>
    lines.flatMap((line) =>
        segments(line).flatMap(([from, to]) => {
            const steps = Math.max(1, Math.ceil(from.distanceTo(to) / 3));
            return Array.from({ length: steps }, (_, i): Spot => {
                const { x, y } = from.clone().lerp(to, (i + 0.5) / steps);
                return [x, y];
            });
        }),
    );

describe('the lights round the resort', () => {
    it.each(['freeway', 'avenue', 'street'] as const)('follow every %s', (kind) => {
        const middles = along(streets.filter((each) => each.kind === kind).map(({ line }) => line));
        expect(middles.length).toBeGreaterThan(80);
        expect(dark(middles)).toEqual([]);
    });

    it('follow the smaller roads, behind the scenes too', () => {
        expect(dark(along([...surroundings.roads, ...RESORT.roads]))).toEqual([]);
    });

    it('reach the walls of every building and house', () => {
        const { houses } = surroundings;
        const doors = Array.from({ length: houses.length / 4 }, (_, i): Spot => {
            const [x0 = 0, , x1 = 0, z1 = 0] = houses.slice(i * 4, i * 4 + 4);
            return [(x0 + x1) / 2, z1];
        });
        const walls = surroundings.buildings
            .filter(({ style }) => style !== 'canopy')
            .flatMap(({ outline }) => along([outline]));
        expect(dark([...doors, ...walls])).toEqual([]);
        const lights = [true, false].flatMap((home) => wallLamps(RESORT, zones, home));
        expect(lights.length / 3).toBeGreaterThan(surroundings.buildings.length);
    });

    it('leave hardly any of a parking lot dark', () => {
        const spots = [...surroundings.parking, ...parking].flatMap((lot) => {
            const corners = points(lot);
            const { x0, x1, z0, z1 } = extent(corners);
            const inside: Spot[] = [];
            for (let x = x0 + 0.5; x < x1; x += 1)
                for (let z = z0 + 0.5; z < z1; z += 1)
                    if (contains(corners, x, z)) inside.push([x, z]);
            return inside;
        });
        expect(spots.length).toBeGreaterThan(1500);
        expect(dark(spots).length / spots.length).toBeLessThan(0.12);
    });

    it('fade out before the edge of what is painted', () => {
        const { x, z, width, depth } = LAMPED;
        const ends = plan.paths.flatMap(({ line, strokes }) => {
            const half = Math.max(...strokes.map(([wide]) => wide)) / 2;
            return points(line).filter(
                (at) =>
                    at.x - half < x ||
                    at.x + half > x + width ||
                    at.y - half < z ||
                    at.y + half > z + depth,
            );
        });
        expect(ends).toEqual([]);
    });

    it.each([
        ['the parking structures', -70, -60],
        ['the freeway', 60, -40],
        ['Harbor Boulevard', 33.5, -20],
        ['Katella Avenue', -20, 64],
        ['the north of Disneyland Drive', -34.8, -68.7],
        ['the bend of Disneyland Drive', -45.6, -59.9],
    ])('stay on at %s after the parks close', (_, x, z) =>
        expect(litLate(x, z)).toBeGreaterThan(0.75),
    );
    it.each([
        ["Galaxy's Edge", -30, -60],
        ['Toontown', 2, -70],
        ['Cars Land', 0, 50],
    ])('go down at %s', (_, x, z) => expect(litLate(x, z)).toBe(0));
});

describe('the lamp posts round the resort', () => {
    it('stand along the freeway, the side streets, the roads and the lots', () => {
        for (const kind of ['freeway', 'street', 'road', 'lot', 'deck'] as const)
            expect(lamps.filter((lamp) => lamp.kind === kind).length, kind).toBeGreaterThan(30);
    });

    it('keep off every road and out of every building', () => {
        const ground = lamps.filter(({ kind }) => kind !== 'deck');
        const roads = [
            ...streets.map(({ line, lanes }) => [line, (lanes * LANE) / 2] as const),
            ...surroundings.roads.map((line) => [line, 0.31] as const),
        ].flatMap(([line, half]) => segments(line).map((part) => ({ part, half })));
        const walls = [...surroundings.buildings, ...RESORT.buildings].map(({ outline }) =>
            points(outline),
        );
        const astray = ground.filter(
            ({ x, z }) =>
                roads.some(({ part, half }) => nearSegment(part, x, z, half)) ||
                walls.some((corners) => contains(corners, x, z)),
        );
        expect(astray).toEqual([]);
    });

    it('stand on the open roofs, which are lit from above', () => {
        const [north] = DECKS;
        if (!north) throw new Error('There are no parking structures');
        const roof = lamps.filter(
            ({ kind, base }) => kind === 'deck' && Math.abs(base - roofOf(north)) < 1e-6,
        );
        for (const { x, z } of roof) {
            const under = DECKS.some(
                (deck) =>
                    x > deck.x[0] &&
                    x < deck.x[1] &&
                    z > deck.z[0] &&
                    z < deck.z[1] &&
                    !(deck.well && z > deck.well[1][0] && z < deck.well[1][1]),
            );
            expect(under, `${x},${z}`).toBe(true);
        }
        expect(plan.decks?.length).toBe(4);
    });

    it('leave light on every floor inside the structures', () => {
        const pieces = createPieces({ windowed: true });
        addParkingStructures(pieces);
        const { geometry } = pieces.build(createUniforms());
        const [wall, position] = [geometry.getAttribute('wall'), geometry.getAttribute('position')];
        const glowing = Array.from({ length: wall.count }, (_, i) => i)
            .filter((i) => Math.round(wall.getY(i)) === WALL.neon)
            .map((i) => position.getY(i));
        expect(Math.min(...glowing)).toBeLessThan(0.5);
        expect(Math.max(...glowing)).toBeGreaterThan(2);
    });
});
