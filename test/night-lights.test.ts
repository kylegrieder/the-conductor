import { BoxGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { LIT_GLASS, WALL } from '../page/scene/architecture';
import { AUTOPIA_ROADS } from '../page/scene/autopia-road';
import { visibleTrack } from '../page/scene/big-thunder-track';
import { addDisneylandHotel, HOTEL_TOWERS } from '../page/scene/disneyland-hotel';
import { carLights, createHeadlights } from '../page/scene/headlights';
import { lightLevel, planLamplight } from '../page/scene/lamplight';
import { createUniforms, LAMPED } from '../page/scene/materials';
import { contains, extent, points, ring, segments } from '../page/scene/outline';
import { createPieces, type Pieces } from '../page/scene/pieces';
import { HOTEL_WALKS, POOLS } from '../page/scene/grand-californian-grounds';
import { addLamplightLounge } from '../page/scene/lamplight-lounge';
import { addPierCanopy } from '../page/scene/pier-canopy';
import { addPierGateway } from '../page/scene/pier-gateway';
import { addPixarPlaceHotel, PLACE_TOWER } from '../page/scene/pixar-place-hotel';
import { RACE, roadPoints, SCENIC } from '../page/scene/racers-road';
import { hotelPaths, hotelPools, onHotelGrounds } from '../page/scene/resort-grounds';
import { LITTLE_LINE } from '../page/scene/storybook';
import { planLateLight } from '../page/scene/late-light';
import { createZones } from '../page/scene/zones';
import { RESORT } from './map-fixture';

type Spot = readonly [x: number, z: number];

const zones = createZones(RESORT);
const litLate = planLateLight(RESORT).at;
const plan = planLamplight(RESORT, zones);
const level = lightLevel(plan);
// About what one lamp gives to the edge of its path; the unlit ways behind the scenes have 0.04.
const LIT = 0.06;
const dark = (spots: readonly Spot[]) =>
    spots.filter((spot) => level(...spot) < LIT).map(([x, z]) => `${x.toFixed(1)},${z.toFixed(1)}`);
const along = (lines: readonly (readonly number[])[]): readonly Spot[] =>
    lines.flatMap((line) =>
        segments(line).flatMap(([from, to]) => {
            const steps = Math.max(1, Math.ceil(from.distanceTo(to) / 0.8));
            return Array.from({ length: steps + 1 }, (_, i): Spot => {
                const { x, y } = from.clone().lerp(to, i / steps);
                return [x, y];
            });
        }),
    );
const road = (of: Parameters<typeof roadPoints>[0]): readonly Spot[] =>
    roadPoints(of, 0.5).map(({ at }) => [at.x, at.z]);
const inWater = (x: number, z: number, near: readonly number[]): readonly Spot[] => {
    const [x0 = 0, x1 = 0, z0 = 0, z1 = 0] = near;
    const found: Spot[] = [];
    for (let i = x0; i <= x1; i += x)
        for (let j = z0; j <= z1; j += z)
            if (
                RESORT.water.some(
                    ({ outline, holes }) =>
                        contains(ring(outline), i, j) &&
                        !holes.some((hole) => contains(ring(hole), i, j)),
                )
            )
                found.push([i, j]);
    return found;
};

describe('lamplight', () => {
    it('reaches every ride', () => {
        expect(dark(RESORT.rides.map(({ x, z }) => [x, z]))).toEqual([]);
    });

    it('covers every path in a land that guests visit', () => {
        const visited = along(RESORT.paths).filter(([x, z]) => zones.zoneAt(x, z) !== 'plain');
        expect(visited.length).toBeGreaterThan(1000);
        expect(dark(visited)).toEqual([]);
    }, 20_000);

    it('covers the paths of Downtown Disney and the hotels', () => {
        const paths = along([...hotelPaths(RESORT), ...HOTEL_WALKS.map(({ line }) => line.flat())]);
        expect(paths.filter(([x]) => x < -62).length).toBeGreaterThan(100);
        expect(dark(paths)).toEqual([]);
    });

    it.each([
        ['Casey Jr. Circus Train', LITTLE_LINE.curve.getSpacedPoints(80)],
        ['Big Thunder Mountain', visibleTrack().flat()],
    ])('follows the track of %s', (_, track) => {
        const spots = track.map((at): Spot => ('x' in at ? [at.x, at.z] : [at[0], at[2]]));
        expect(dark(spots)).toEqual([]);
    });

    it('follows the roads of Autopia and Radiator Springs Racers', () => {
        expect(dark([...AUTOPIA_ROADS, RACE, SCENIC].flatMap(road))).toEqual([]);
    });

    it.each([
        ['the Jungle Cruise', [-15.8, -4, -27.8, -11]],
        ['Storybook Land', [-4.4, 7.4, -54.4, -50.3]],
    ])('leaves little of the water of %s dark', (_, box) => {
        const river = inWater(0.5, 0.5, box);
        expect(river.length).toBeGreaterThan(50);
        expect(dark(river).length / river.length).toBeLessThan(0.12);
    });

    it('climbs the mountains and the hotel towers', () => {
        const { matterhorn, space, grizzly } = RESORT.landmarks;
        const tops: readonly Spot[] = [
            [matterhorn[0], matterhorn[1]],
            [space[0], space[1]],
            [grizzly[0], grizzly[1]],
            [-12.4, -46.2],
            ...HOTEL_TOWERS.map(({ x, z }): Spot => [x, z]),
        ];
        const lifted = ([x, z]: Spot) =>
            plan.pools.some(
                (pool) => (pool.high ?? 0) > 0.7 && Math.hypot(pool.x - x, pool.z - z) < pool.reach,
            );
        expect(tops.filter((top) => !lifted(top))).toEqual([]);
    });

    // How bright the lights on the walls are at the brightest spot of a tower, and at its darkest.
    const floodlight = ({ x, z, turn, length, depth }: (typeof HOTEL_TOWERS)[number]) => {
        const [wide, deep] = turn ? [depth, length] : [length, depth];
        const levels = [-0.5, -0.25, 0, 0.25, 0.5].flatMap((across) =>
            [-0.5, 0, 0.5].map((out) =>
                plan.pools.reduce((sum, pool) => {
                    const away = Math.hypot(pool.x - x - across * wide, pool.z - z - out * deep);
                    const lit = (pool.high ?? 0) > 0.7 && away < pool.reach;
                    return sum + (lit ? pool.strength * (1 - away / pool.reach) : 0);
                }, 0),
            ),
        );
        return { most: Math.max(...levels), least: Math.min(...levels) };
    };

    it.each(HOTEL_TOWERS.map((tower) => [tower.name, tower] as const))(
        'floods the %s tower about as brightly as a tower that stands alone',
        (_, tower) => {
            const [alone] = HOTEL_TOWERS.filter(({ name }) => name === 'Frontier').map(floodlight);
            const { most, least } = floodlight(tower);
            expect(most).toBeLessThan((alone?.most ?? 0) * 1.6);
            expect(least).toBeGreaterThan((alone?.least ?? 0) * 0.8);
        },
    );

    it('makes every hotel pool glow', () => {
        const outlines = [...hotelPools(RESORT), ...POOLS.map((pool) => pool.flat())];
        const middles = outlines.map((pool): Spot => {
            const { x0, x1, z0, z1 } = extent(points(pool));
            return [(x0 + x1) / 2, (z0 + z1) / 2];
        });
        expect(middles.length).toBeGreaterThan(5);
        expect(dark(middles)).toEqual([]);
    });

    it('leaves the wild north of the river dark', () => {
        expect(level(-24, -52)).toBeLessThan(LIT);
    });

    it('is painted where every light is, and fades out before the edge', () => {
        const { x, z, width, depth } = LAMPED;
        const outside = plan.pools.filter(
            (pool) =>
                pool.x - pool.reach < x ||
                pool.x + pool.reach > x + width ||
                pool.z - pool.reach < z ||
                pool.z + pool.reach > z + depth,
        );
        expect(outside).toEqual([]);
        expect(onHotelGrounds(x + 1, 0)).toBe(false);
    });
});

// The window attributes of whatever a model draws, as [bays along, storeys up, pattern].
function windowsOf(draw: (pieces: Pieces) => void) {
    const pieces = createPieces({ windowed: true });
    draw(pieces);
    const { geometry } = pieces.build(createUniforms());
    const [wall, position] = [geometry.getAttribute('wall'), geometry.getAttribute('position')];
    return Array.from({ length: wall.count }, (_, i) => ({
        pattern: Math.round(wall.getY(i)),
        storey: wall.getZ(i) % 1,
        bay: wall.getX(i),
        up: position.getY(i),
        x: position.getX(i),
        z: position.getZ(i),
    }));
}

describe('the Lamplight Lounge', () => {
    const roofs: readonly (readonly [name: string, x: number, z: number])[] = [
        ['lounge', -18.13, 42.93],
        ['dock', -20, 41.6],
        ['bar', -19, 44.55],
        ['tent', -16.75, 44.4],
        ['western tower', -17.8, 41.05],
        ['eastern tower', -15.98, 41],
    ];

    it.each(roofs)('is floodlit over its %s', (_, x, z) => {
        const lit = plan.pools.filter(
            (pool) => (pool.high ?? 0) > 0.7 && Math.hypot(pool.x - x, pool.z - z) < pool.reach / 2,
        );
        expect(lit).not.toEqual([]);
    });

    it.each(roofs)('has a string of bulbs round its %s', (_, x, z) => {
        const bulbs = [addPierGateway, addPierCanopy, addLamplightLounge]
            .flatMap(windowsOf)
            .filter((at) => at.pattern === WALL.neon && Math.hypot(at.x - x, at.z - z) < 1);
        const sides = new Set(bulbs.map((at) => `${at.x > x},${at.z > z}`));
        expect(sides.size).toBe(4);
    });
});

describe('hotel rooms', () => {
    it('have windows on every floor of the Pixar Place Hotel', () => {
        const rooms = windowsOf(addPixarPlaceHotel).filter(({ pattern }) => pattern === WALL.rooms);
        expect(Math.max(...rooms.map(({ up }) => up))).toBeCloseTo(PLACE_TOWER.height, 1);
        const [first] = rooms;
        expect(first?.storey).toBeCloseTo(PLACE_TOWER.height / PLACE_TOWER.floors, 2);
        expect(Math.max(...rooms.map(({ bay }) => bay))).toBeGreaterThan(8);
    });

    it.each(HOTEL_TOWERS.map((tower) => [tower.name, tower] as const))(
        'have windows up the whole %s tower',
        (_, { x, z, turn, length, depth, height }) => {
            const [wide, deep] = turn ? [depth, length] : [length, depth];
            const rooms = windowsOf(addDisneylandHotel).filter(
                (at) =>
                    at.pattern === WALL.rooms &&
                    Math.abs(at.x - x) < wide / 2 &&
                    Math.abs(at.z - z) < deep / 2,
            );
            expect(Math.max(...rooms.map(({ up }) => up))).toBeGreaterThan(height * 0.95);
        },
    );

    it('light up behind shop glass, and nothing else does', () => {
        const [glass = '#33505c'] = [...LIT_GLASS].map(String);
        const shades = windowsOf((pieces) => {
            const put = pieces.group(0, 0);
            put(new BoxGeometry(1, 1, 1), glass, [0, 0.5, 0]);
            put(new BoxGeometry(1, 1, 1), '#ffffff', [3, 0.5, 0]);
        });
        const lit = shades.filter(({ pattern }) => pattern === WALL.glass);
        expect(lit.length).toBeGreaterThan(0);
        expect(lit.every(({ x }) => x < 1)).toBe(true);
    });
});

describe('after the parks close', () => {
    it.each([
        ['Disneyland Drive, under the bridge', -46.5, 1],
        ['Disneyland Drive, beside the trams', -48.2, -45],
        ['the parking structures', -70, -60],
        ['the south of the west lot', -81, -13.5],
        ['the lot before the Disneyland Hotel', -71, -5],
        ['its west edge', -77.4, -8],
        ['the loop before the hotel', -61, -5],
        ['the south of the east lot', -55, -9.5],
        ["the Disneyland Hotel's west parking", -82, -1],
        ['the lot south of the Disneyland Hotel', -55, 17],
        ['the lot round the Pixar Place Hotel', -59, 34],
        ['the road behind Toontown', 2, -78.8],
        ['the Parade Building', -18, -76],
        ['the Roundhouse', 20.3, -73],
        ['the ground by the freeway', 27, -66],
    ])('stay lit at %s', (_, x, z) => expect(litLate(x, z)).toBeGreaterThan(0.75));

    it.each([
        ['Main Street', 0, -18],
        ['the Jungle Cruise', -22, -18],
        ['Grizzly River Run', -14, 20],
        ['Redwood Creek', -24, 26],
        ['the Disneyland Hotel', -70, 0],
        ['its towers', -54, -4],
        ['its pools', -74, 10],
        ['the west of the shopping street', -52, 1],
        ['the east of the shopping street', -30, 1],
        ["the Grand Californian's pools", -27, 18],
        ["the Grand Californian's south wing", -34, 25],
        ['the Pixar Place Hotel', -52, 32],
        ['the corner of Disneyland by the shops', -24, -7],
        ['the tram road by the shops', -33.3, -8.1],
        ['the tram road beside Disneyland Drive', -46.2, -45],
    ])('go down with the parks at %s', (_, x, z) => expect(litLate(x, z)).toBeLessThan(0.1));

    it('fade along the shopping street without a line across it, where it bridges the road', () => {
        const levels = Array.from({ length: 500 }, (_, i) => litLate(-60 + i * 0.1, 1));
        const steps = levels.slice(1).map((level, i) => Math.abs((levels[i] ?? 0) - level));
        expect(Math.max(...steps)).toBeLessThan(0.1);
    });
});

describe('headlights', () => {
    it('move along the roads with their cars once it is dark', () => {
        const uniforms = createUniforms();
        uniforms.night.value = 1;
        const { object, move } = createHeadlights(uniforms);
        const position = object.geometry.getAttribute('position');
        const before = Array.from(position.array);
        move(3);
        expect(position.count).toBe(carLights().length);
        const moved = Array.from(
            { length: position.count },
            (_, i) =>
                Math.hypot(
                    position.getX(i) - (before[i * 3] ?? 0),
                    position.getZ(i) - (before[i * 3 + 2] ?? 0),
                ) > 0.05,
        );
        expect(moved.every(Boolean)).toBe(true);
    });
});
