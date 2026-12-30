import { Color, type Curve, type Vector3 } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { LOOKOUT } from './airfield';
import { AUTOPIA_ROADS, HALF_ROAD } from './autopia-road';
import { thunderRockFootprints } from './big-thunder-rocks';
import { visibleTrack } from './big-thunder-track';
import { HEADQUARTERS } from './campus-headquarters';
import { HOTEL_TOWERS } from './disneyland-hotel';
import { standingOn } from './cleared';
import { RING_BAR } from './downtown-east';
import { FIGS } from './downtown-trees';
import { STAGE } from './downtown-west';
import { MILL } from './eureka-mill';
import { TOWER as CONTROL } from './falcon-berth';
import { TOWER } from './guardians-tower';
import { WATER_TOWER } from './hollywood-backlot';
import { THEATER } from './hollywood-signs';
import { BREAD_TOWER } from './fransokyo-fronts';
import { EMBLEM, GATE_HOUSE } from './fransokyo-street';
import { FALLS } from './jungle-cruise';
import type { Pool } from './lamplight';
import { TURRET } from './toontown-downtown';
import { FOUNTAIN } from './toontown-park';
import { MARKET, THEATER as CAPITOON } from './toontown-theater';
import { contains, extent, points, ring, ringCentre } from './outline';
import { LOUNGE_LIGHTS } from './lamplight-lounge';
import { isPierCoaster, pierCoasterCurve } from './pier-coaster';
import { PLACE_SLABS } from './pixar-place-hotel';
import { RACE, roadPoints, SCENIC, type Road } from './racers-road';
import { POOLS } from './grand-californian-grounds';
import { hotelPools } from './resort-grounds';
import { COTTAGES, LITTLE_LINE } from './storybook';

type Spot = readonly [x: number, y: number, z: number];
interface Lamp {
    readonly at: Spot;
    readonly colour: string;
    // The light it throws on the ground, if that can be seen.
    readonly pool?: Omit<Pool, 'x' | 'z' | 'colour'>;
}

const [AMBER, LANTERN, PEARL] = ['#ffb052', '#ff9a3c', '#ffe0a8'] as const;
const FAIR = [PEARL, '#ffcf5a', PEARL, '#ff7a5c', PEARL, '#7fd0ff'] as const;
const PIER = [PEARL, '#ff5a4a', PEARL, '#ffd23e'] as const;

const every = <T>(items: readonly T[], n: number): readonly T[] =>
    items.filter((_, i) => i % n === 0);
const pickOf = (colours: readonly string[], i: number): string =>
    colours[i % colours.length] ?? PEARL;

function alongCurve(curve: Curve<Vector3>, gap: number): readonly Vector3[] {
    return curve.getSpacedPoints(Math.max(1, Math.round(curve.getLength() / gap)));
}

// Evenly spaced points round the shore of whichever water lies at a spot, islands included.
function shoreOf(map: ResortMap, [x, z]: readonly [number, number], gap: number): readonly Spot[] {
    const water = map.water.find(({ outline }) => contains(ring(outline), x, z));
    return [water?.outline ?? [], ...(water?.holes ?? [])].flatMap((outline) => {
        const corners = points(outline);
        let left = gap / 2;
        return corners.flatMap((from, i) => {
            const to = corners[(i + 1) % corners.length] ?? from;
            const length = from.distanceTo(to);
            const found: Spot[] = [];
            for (; left < length; left += gap) {
                const at = from.clone().lerp(to, left / length);
                found.push([at.x, 0, at.y]);
            }
            left -= length;
            return found;
        });
    });
}

const raised = ([x, y, z]: Spot, up: number): Spot => [x, y + up, z];

// Bulbs strung over the little railway, and round the banks of the canal below it.
function storybookLamps(map: ResortMap): readonly Lamp[] {
    const line = alongCurve(LITTLE_LINE.curve, 0.3).map(({ x, y, z }, i) => ({
        at: [x, y + 0.24, z] as const,
        colour: pickOf(FAIR, i),
        ...(i % 3 === 0 && { pool: { reach: 1, strength: 0.17, high: 0.2 } }),
    }));
    const banks = shoreOf(map, [4.1, -52.55], 0.5).map((at, i) => ({
        at: raised(at, 0.13),
        colour: i % 3 ? AMBER : PEARL,
        pool: { reach: 0.85, strength: 0.1 },
    }));
    const cottages = COTTAGES.map(([x, z]) => ({
        at: [x, 0.09, z] as const,
        colour: LANTERN,
        pool: { reach: 0.5, strength: 0.26 },
    }));
    return [...line, ...banks, ...cottages];
}

function roadLamps(road: Road, gap: number, out: number, lamp: Omit<Lamp, 'at'>, up: number) {
    return roadPoints(road, gap).map(({ at, side, half }, i): Lamp => {
        const reach = (half + out) * (i % 2 ? 1 : -1);
        return { at: [at.x + side.x * reach, at.y + up, at.z + side.z * reach], ...lamp };
    });
}

// Lamps on alternate sides of Autopia's roads.
const autopiaLamps = (): readonly Lamp[] =>
    AUTOPIA_ROADS.flatMap((road) =>
        roadLamps(
            road,
            1.15,
            HALF_ROAD * 0.6,
            { colour: PEARL, pool: { reach: 1.7, strength: 0.22 } },
            0.42,
        ),
    );

// Floodlights at the foot of Ornament Valley's cliffs, and low lamps beside its roads.
const racersLamps = (): readonly Lamp[] =>
    [RACE, SCENIC].flatMap((road) =>
        roadLamps(
            road,
            1.3,
            0.2,
            { colour: '#ff9450', pool: { reach: 2.1, strength: 0.36, high: 0.75 } },
            0.1,
        ),
    );

// Few and dim, because the jungle is meant to feel wild after dark.
function jungleLamps(map: ResortMap): readonly Lamp[] {
    const lanterns = shoreOf(map, [-13.4, -20.1], 1.5).map((at) => ({
        at: raised(at, 0.24),
        colour: LANTERN,
        pool: { reach: 1.5, strength: 0.2 },
    }));
    const falls = {
        at: [FALLS.x, 0.2, FALLS.z] as const,
        colour: '#5fb7d8',
        pool: { reach: 1.8, strength: 0.4, high: 0.5 },
    };
    return [...lanterns, falls];
}

const FIRELIGHT = '#ff7a34';
// The mountain glows orange from below, with miners' lanterns beside the track.
function thunderLamps(): readonly Lamp[] {
    return every(visibleTrack().flat(), 9).map(([x, y, z]) => ({
        at: [x, y + 0.16, z] as const,
        colour: LANTERN,
        pool: { reach: 1.8, strength: 0.14, high: 0.7 },
    }));
}
const thunderFloods = (): readonly Pool[] =>
    thunderRockFootprints().map((outline) => {
        const corners = ring(outline);
        const { x0, x1, z0, z1 } = extent(corners);
        const { x, y } = ringCentre(corners);
        const reach = Math.hypot(x1 - x0, z1 - z0) / 2 + 0.7;
        return { x, z: y, reach, colour: FIRELIGHT, strength: 0.3, high: 0.9 };
    });

// Bulbs along the coaster's rails, which outline it over the bay.
function pierLamps({ coasters }: ResortMap): readonly Lamp[] {
    const line = coasters.find(isPierCoaster);
    if (!line) return [];
    return alongCurve(pierCoasterCurve(line), 0.42).map(({ x, y, z }, i) => ({
        at: [x, y - 0.03, z] as const,
        colour: pickOf(PIER, i),
        ...(i % 4 === 0 && { pool: { reach: 1.7, strength: 0.13, high: 0.4 } }),
    }));
}

const GRIZZLY = { west: -20.8, east: -6.5, north: 12.8, south: 26.4 } as const;
// Lanterns along every stretch of the rapids, whose river the map has in many pieces.
function grizzlyLamps({ water }: ResortMap): readonly Lamp[] {
    const { west, east, north, south } = GRIZZLY;
    return water
        .map(({ outline }) => points(outline))
        .filter((shore) =>
            shore.every(({ x, y }) => x > west && x < east && y > north && y < south),
        )
        .flatMap((shore) => every(shore, 5))
        .map(({ x, y }) => ({
            at: [x, 0.22, y] as const,
            colour: LANTERN,
            pool: { reach: 1.5, strength: 0.24, high: 0.2 },
        }));
}

const flood = (
    x: number,
    z: number,
    reach: number,
    colour: string,
    strength: number,
    high: number,
): Pool => ({ x, z, reach, colour, strength, high });

// Toontown's hills in teal, blue and green, in front of which its shops keep to warmer colours.
const HILL_LIGHTS = ['#20c4d8', '#2f72e8', '#25b8d0', '#3fc99a', '#2f86e0'] as const;
const toontownFloods = (): readonly Pool[] => [
    ...Array.from({ length: 8 }, (_, i) =>
        flood(-5.6 + i * 2.25, -73.3, 2.1, pickOf(HILL_LIGHTS, i), 0.68, 1),
    ),
    flood(CAPITOON.x - 0.3, CAPITOON.z + 0.5, 1.5, '#ffe2b0', 0.5, 0.95),
    flood(FOUNTAIN.x, FOUNTAIN.z, 0.75, '#c45cff', 1, 0.7),
    flood(MARKET.x, MARKET.z, 1.1, '#c8f060', 0.6, 0.8),
    flood(TURRET[0], TURRET[1], 1, '#58b8ff', 0.55, 0.9),
    flood(-2.2, -71.7, 1.2, '#8fe07a', 0.6, 0.9),
    flood(-4.4, -70.1, 1.4, '#6fd0a8', 0.5, 0.85),
    flood(-0.1, -71, 1, '#ff9ad0', 0.4, 0.8),
    flood(8.5, -67.4, 1.4, '#ff7a4a', 0.6, 0.9),
    flood(7.2, -69.8, 1.4, '#ffb458', 0.55, 0.8),
];

// Gold on the fluted fronts of Downtown Disney, violet on its stage and amber in its great trees.
const downtownFloods = (): readonly Pool[] => [
    flood(-37.4, -1.5, 1.4, '#ffbe5c', 0.6, 0.9),
    flood(-34.8, -0.4, 1.3, '#ffbe5c', 0.55, 0.9),
    flood(-35.3, 2.2, 1.3, '#ffbe5c', 0.6, 0.9),
    flood(-38.5, 0.9, 1.1, '#ffbe5c', 0.5, 0.8),
    flood(-38.6, -3.2, 1.3, '#ff9a8a', 0.4, 0.7),
    flood(RING_BAR.x, RING_BAR.z, 1.2, '#ffb060', 0.45, 0.3),
    flood(-42.8, 0.6, 1.7, '#ffc46a', 0.65, 0.7),
    flood(-28.6, 1.9, 1.3, '#ffc080', 0.5, 0.7),
    flood(STAGE.x, STAGE.z, 1, '#6a5cff', 0.9, 0.6),
    flood(-58, 4.2, 1.3, '#ff9e3d', 0.6, 0.7),
    flood(-53.9, 3.9, 1.2, '#ffe6c0', 0.45, 0.8),
    flood(-53.9, 7.5, 1.7, '#bfe8f0', 0.4, 0.7),
    flood(-55.4, 9, 1.4, '#ffe6c0', 0.5, 0.8),
    flood(-49.8, 2.4, 1.4, '#ffe0b0', 0.35, 0.8),
    flood(-55, -2, 1.4, '#ffb05a', 0.5, 0.9),
    flood(-51.4, -1.6, 1.4, '#7fb0ff', 0.4, 0.8),
    flood(-23.9, 5.8, 1.2, '#ffd890', 0.55, 0.7),
    flood(-15, 3.8, 1.1, '#ffd890', 0.5, 0.7),
    ...FIGS.map(([x, z]) => flood(x, z, 0.95, '#ff9a58', 0.5, 0.75)),
];

// Landmarks lit from the ground, each in the colours it is known for after dark.
function landmarkFloods({ landmarks, props }: ResortMap): readonly Pool[] {
    const { matterhorn, space, grizzly, castle } = landmarks;
    const smallWorld = props.filter(({ kind }) => kind === 'smallworld');
    return [
        flood(matterhorn[0], matterhorn[1], 5.2, '#8fb4ff', 0.75, 1),
        flood(space[0], space[1], 5.4, '#a9c6ff', 0.6, 0.9),
        flood(grizzly[0], grizzly[1], 4.2, '#f6dcb4', 0.8, 1),
        flood(castle[0], castle[1], 3.4, '#ff9fd0', 0.5, 0.95),
        // The spires over Black Spire Outpost, and the cliffs that shelter the Resistance
        flood(-21, -67.4, 3.6, '#d08a3c', 0.6, 0.35),
        // The ship in cool white beside its warm tower, and the First Order's shuttle in blue
        flood(-20.7, -65.5, 1.9, '#d8dcff', 0.55, 0.4),
        flood(CONTROL.x, CONTROL.z, 1.1, '#ffd9a0', 0.55, 0.85),
        flood(-12.5, -58.9, 1.4, '#5c8cff', 0.85, 0.9),
        flood(-12.8, -58.3, 0.8, '#e8b45a', 0.45, 0.5),
        flood(-33, -58, 6, '#ffa45c', 0.5, 0.75),
        flood(-37, -52.6, 5, '#8fd08a', 0.3, 0.6),
        ...smallWorld.map(({ x, z }) => flood(x, z, 4.5, '#ffe2c0', 0.5, 0.9)),
        flood(TOWER.x, TOWER.z, 4, '#ff5a3c', 0.6, 1),
        // Carthay Circle in warm white, and the fronts of Hollywood Boulevard
        ...props
            .filter(({ kind }) => kind === 'carthay')
            .map(({ x, z }) => flood(x - 0.2, z - 0.15, 2.3, '#ffdc98', 0.8, 1)),
        flood(5.7, 15.4, 1.5, '#ff8a6a', 0.45, 0.7),
        flood(THEATER.x, THEATER.z - 0.5, 1.6, '#ff9a78', 0.4, 0.7),
        flood(12.5, 17, 1.8, '#b48aff', 0.45, 0.7),
        flood(18.1, 16.9, 2.6, '#ffe0b0', 0.6, 0.95),
        flood(WATER_TOWER.x, WATER_TOWER.z, 1.3, '#ffe8c8', 0.4, 0.8),
        // Headquarters in blue and the workshop's corner in red
        flood(HEADQUARTERS.x, HEADQUARTERS.z, 2.4, '#2a62ff', 0.8, 0.9),
        flood(5, 27.9, 1.6, '#ff3a34', 0.6, 0.8),
        // Route 66: the café, the paint shop, the curios, the garage and the tie-dyed dome
        flood(0.1, 38.9, 2.2, '#2fe6d6', 0.6, 0.7),
        flood(2.6, 40.9, 2, '#35e08a', 0.55, 0.8),
        flood(3.5, 37.6, 1.5, '#ffb54a', 0.45, 0.7),
        flood(4.7, 39.2, 1.4, '#ffe0b0', 0.4, 0.6),
        ...props
            .filter(({ kind }) => kind === 'geodesic')
            .map(({ x, z }) => flood(x, z, 1.5, '#d850d0', 0.6, 0.7)),
        // San Fransokyo's bridge, its bakery's tower and the street of lanterns
        flood(-14.68, 35.37, 1.3, '#ff7a48', 0.8, 1),
        flood(-13.27, 36.14, 1.3, '#ff7a48', 0.8, 1),
        flood(BREAD_TOWER.x, BREAD_TOWER.z, 1.3, '#ffe6b8', 0.7, 1),
        flood(GATE_HOUSE.x - 0.5, GATE_HOUSE.z + 0.35, 1.2, '#ff9a5a', 0.6, 0.6),
        flood(GATE_HOUSE.x, GATE_HOUSE.z, 0.7, '#ffe6c0', 0.8, 0.9),
        flood(EMBLEM.x, EMBLEM.z, 0.7, '#ffe2b0', 0.8, 0.8),
        flood(-10.4, 34, 1.3, '#ff9a68', 0.45, 0.4),
        flood(-13.3, 38.4, 1.7, '#ffc070', 0.4, 0.3),
        // Grizzly Peak: the golden mill, the falls under the flume, the green hangar and its lookout
        flood(MILL.x - 0.4, MILL.z, 1.5, '#ffb52e', 1, 1),
        flood(-13, 16, 0.9, '#c0d8ff', 0.6, 0.4),
        ...[-12, -9.4, -6.8].map((x) => flood(x, 8.9, 1.9, '#3ad08c', 0.55, 0.9)),
        flood(LOOKOUT.x, LOOKOUT.z, 0.9, '#ffb890', 0.6, 1),
        flood(-10.9, 12.6, 1.1, '#ffe8b0', 0.5, 0.7),
        flood(-16.9, 20.6, 1.1, '#ffd890', 0.45, 0.5),
        // The signs of Goofy's Sky School
        flood(-38.4, 29.5, 2.4, '#dbe6ff', 0.5, 1),
        // Jumpin' Jellyfish, Golden Zephyr and the Silly Symphony Swings
        flood(-34.62, 34.72, 0.75, '#1c34ff', 1, 1),
        flood(-33.62, 34.08, 0.75, '#1c34ff', 1, 1),
        flood(-30.2, 34.8, 1.3, '#ff8a60', 0.38, 1),
        flood(-33.9, 38.2, 1.4, '#ffd9a0', 0.14, 1),
        ...LOUNGE_LIGHTS.map(([x, z, reach]) => flood(x, z, reach, '#ffcf8c', 0.42, 0.9)),
        ...toontownFloods(),
        ...downtownFloods(),
        // Tiana's hill
        flood(-34.4, -32.6, 5, '#7d8cff', 0.5, 0.75),
    ];
}

// The villas' towers stand so close together that two lights reach them all.
const LIT_BY_NEIGHBOURS = ['Villas', 'Villas steps 10', 'Villas steps 6', 'Villas steps 5'];
const FLOODED = HOTEL_TOWERS.filter(({ name }) => !LIT_BY_NEIGHBOURS.includes(name));

// Lights in the flower beds climb the hotels' walls.
const hotelFloods = (): readonly Pool[] =>
    [...FLOODED, ...PLACE_SLABS].map(({ x, z }) => flood(x, z, 5.5, '#ffb070', 0.22, 0.85));

// Swimming pools glow from under the water.
const swimmingPools = (map: ResortMap): readonly Pool[] =>
    [...hotelPools(map), ...POOLS.map((pool) => pool.flat())].map((outline: Flat) => {
        const corners = ring(outline);
        const { x0, x1, z0, z1 } = extent(corners);
        const { x, y } = ringCentre(corners);
        const reach = Math.max(x1 - x0, z1 - z0) * 0.75 + 0.5;
        return { x, z: y, reach, colour: '#37c8e6', strength: 0.75 };
    });

function lampsOf(map: ResortMap): readonly Lamp[] {
    const stands = standingOn(map);
    return [
        ...storybookLamps(map),
        ...autopiaLamps(),
        ...jungleLamps(map),
        ...thunderLamps(),
        ...racersLamps(),
        ...grizzlyLamps(map),
        ...pierLamps(map),
    ].filter(({ at: [x, , z] }) => stands(x, z));
}

export function ridePools(map: ResortMap): readonly Pool[] {
    const stands = standingOn(map);
    return [
        ...lampsOf(map).flatMap(({ at: [x, , z], colour, pool }) =>
            pool ? [{ x, z, colour, ...pool }] : [],
        ),
        ...thunderFloods(),
        ...landmarkFloods(map),
        ...hotelFloods(),
        ...swimmingPools(map),
    ].filter(({ x, z }) => stands(x, z));
}

// Where every bulb hangs, and its colour, ready to be drawn as one cloud of points.
export function rideBulbs(map: ResortMap) {
    const lamps = lampsOf(map);
    return {
        positions: lamps.flatMap(({ at }) => at),
        colours: lamps.flatMap(({ colour }) => new Color(colour).toArray()),
    };
}
