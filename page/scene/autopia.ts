import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, SphereGeometry, Vector3 } from 'three';

import type { Flat } from '../map/types';
import {
    AUTOPIA_ROADS,
    BRIDGE_AT,
    EIGHT_ROAD,
    HALF_ROAD,
    LANE,
    LONG_ROAD,
    autopiaRoadFootprints,
} from './autopia-road';
import { circle } from './outline';
import type { Pieces, Put } from './pieces';
import { roadPoint, roadPoints, type Road } from './racers-road';
import { sweep } from './sweep';
import { addTimber, type Point } from './timber';

const [CONCRETE, KERB, RAIL, PIER] = ['#c9c6bc', '#ece8dc', '#6d7073', '#aeaaa0'];
const [POST, CREAM, TEAL, AMBER] = ['#46607a', '#f0ece0', '#58a9a4', '#e0a63c'];
const STEP = 0.22;

// The same road, moved to one side and up, for its kerbs and rails.
function shifted(road: Road, aside: number, up: number): CatmullRomCurve3 {
    const line = roadPoints(road, STEP)
        .slice(0, -1)
        .map(({ at, side }) =>
            at
                .clone()
                .addScaledVector(side, aside)
                .add(new Vector3(0, up, 0)),
        );
    return new CatmullRomCurve3(line, true, 'centripetal');
}

function addRoad(put: Put, road: Road): void {
    const steps = Math.ceil(road.length / STEP);
    put(sweep(shifted(road, 0, -0.02), steps, HALF_ROAD * 2, 0.04), CONCRETE, [0, 0, 0]);
    for (const side of [-1, 1]) {
        const kerb = sweep(shifted(road, side * HALF_ROAD, 0.005), steps, 0.03, 0.05);
        put(kerb, KERB, [0, 0, 0]);
        put(sweep(shifted(road, side * LANE, 0.004), steps, 0.02, 0.016), RAIL, [0, 0, 0]);
    }
}

// Solid ramps up to the bridge, which stands on two pairs of piers over the road below.
function addBridge(put: Put): void {
    const climbs = roadPoints(EIGHT_ROAD, 0.3).filter(({ at }) => at.y > 0.08);
    climbs.forEach(({ at, side, along }) => {
        const away = Math.hypot(at.x - BRIDGE_AT[0], at.z - BRIDGE_AT[1]);
        const next = roadPoint(EIGHT_ROAD, along + 0.32).at;
        if (away > 0.95) {
            const [low, high] = [at.y / 2 - 0.021, next.y / 2 - 0.021];
            const [from, to]: [Point, Point] = [
                [at.x, low, at.z],
                [next.x, high, next.z],
            ];
            const tall = (at.y + next.y) / 2 - 0.042;
            addTimber(put, PIER, from, to, HALF_ROAD * 2 - 0.04, tall);
        }
        for (const edge of [-HALF_ROAD, HALF_ROAD]) {
            const [x, z] = [at.x + side.x * edge, at.z + side.z * edge];
            put(new BoxGeometry(0.022, 0.1, 0.022), KERB, [x, at.y + 0.06, z]);
        }
    });
    const [first, last] = [climbs[0], climbs.at(-1)];
    if (!first || !last) return;
    for (const edge of [-HALF_ROAD, HALF_ROAD]) {
        const rail = roadPoints(EIGHT_ROAD, 0.3, first.along, last.along);
        rail.slice(1).forEach(({ at, side }, i) => {
            const before = rail[i];
            if (!before) return;
            const end = (point: Vector3, out: Vector3): Point => [
                point.x + out.x * edge,
                point.y + 0.1,
                point.z + out.z * edge,
            ];
            addTimber(put, KERB, end(before.at, before.side), end(at, side), 0.02);
        });
    }
}

const PAD: Flat = [24, -38.62, 26.6, -38.62, 27.1, -39.5, 26.6, -40.2, 25.4, -40.4, 24.7, -40];
const CANOPY = { west: 24.55, east: 26.55, north: -40.12, south: -38.6 } as const;
const CANOPY_POSTS = [
    [24.62, -38.72],
    [25.55, -38.72],
    [26.48, -38.72],
    [24.95, -39.82],
    [25.7, -40.02],
    [26.42, -40.02],
] as const;
const ROOF = 0.56;

// Solar panels over the bay where the cars are boarded, beneath the PeopleMover's old track.
function addCanopy(put: Put): void {
    const { west, east, north, south } = CANOPY;
    for (const [x, z] of CANOPY_POSTS) {
        put(new CylinderGeometry(0.02, 0.02, ROOF, 6), POST, [x, ROOF / 2, z]);
    }
    const [wide, deep] = [(east - west) / 6, (south - north) / 4];
    const frame = new BoxGeometry(east - west + 0.06, 0.018, south - north + 0.06);
    put(frame, CREAM, [(west + east) / 2, ROOF, (north + south) / 2]);
    for (let i = 0; i < 24; i++) {
        const [x, z] = [west + wide * ((i % 6) + 0.5), north + deep * (Math.floor(i / 6) + 0.5)];
        put(new BoxGeometry(wide - 0.05, 0.02, deep - 0.09), '#3b4d78', [x, ROOF + 0.012, z]);
    }
    for (const x of [west + 0.08, (west + east) / 2, east - 0.08]) {
        const beam = new BoxGeometry(0.03, 0.03, south - north);
        put(beam, POST, [x, ROOF - 0.035, (north + south) / 2]);
    }
}

// Lamps over each lane, hung from a beam where the cars leave the bay.
const GANTRY_AT = [26.6, -42] as const;
function addGantry(pieces: Pieces): void {
    const near = roadPoints(LONG_ROAD, 0.1).reduce((best, next) => {
        const away = ({ at }: typeof next) => Math.hypot(at.x - GANTRY_AT[0], at.z - GANTRY_AT[1]);
        return away(next) < away(best) ? next : best;
    });
    const turn = Math.atan2(-near.side.z, near.side.x);
    const put = pieces.group(near.at.x, near.at.z, 1, { turn });
    for (const side of [-0.3, 0.3]) {
        put(new CylinderGeometry(0.018, 0.018, 0.46, 6), POST, [side, 0.23, 0]);
    }
    put(new BoxGeometry(0.66, 0.05, 0.03), CREAM, [0, 0.47, 0]);
    for (const side of [-LANE, LANE]) {
        put(new BoxGeometry(0.045, 0.1, 0.04), POST, [side, 0.4, 0]);
        put(new SphereGeometry(0.014, 6, 4), '#d4483b', [side, 0.425, 0.022]);
        put(new SphereGeometry(0.014, 6, 4), '#66b35a', [side, 0.38, 0.022]);
    }
}

const SHADES = [
    [23.9, -37.55],
    [24.75, -37.6],
    [25.9, -37.55],
] as const;
// Square shades over the lines of waiting drivers.
function addShades(put: Put): void {
    SHADES.forEach(([x, z], i) => {
        put(new CylinderGeometry(0.014, 0.014, 0.4, 6), POST, [x, 0.2, z]);
        put(new CylinderGeometry(0.02, 0.26, 0.08, 4), i % 2 ? CREAM : TEAL, [x, 0.42, z]);
    });
}

const LAMP_GAP = 4.6;
const LAMP_OUT = HALF_ROAD + 0.13;
const MIDDLES = AUTOPIA_ROADS.flatMap((road) => roadPoints(road, 0.1));
const LAMPS = roadPoints(LONG_ROAD, LAMP_GAP, 9, LONG_ROAD.length - 9)
    .map(({ at, side }) => [at.x + side.x * LAMP_OUT, at.z + side.z * LAMP_OUT] as const)
    // A lamp beside one road may not stand in another that runs close by
    .filter(([x, z]) =>
        MIDDLES.every(({ at }) => Math.hypot(at.x - x, at.z - z) > HALF_ROAD + 0.08),
    );

function addLamps(put: Put): void {
    for (const [x, z] of LAMPS) {
        put(new CylinderGeometry(0.01, 0.014, 0.42, 5), POST, [x, 0.21, z]);
        put(new CylinderGeometry(0.075, 0.05, 0.03, 10), AMBER, [x, 0.43, z]);
    }
}

export function addAutopia(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    AUTOPIA_ROADS.forEach((road) => addRoad(put, road));
    addBridge(put);
    addCanopy(put);
    addGantry(pieces);
    addShades(put);
    addLamps(put);
}

export const autopiaFootprints = (): readonly Flat[] => [
    ...autopiaRoadFootprints(),
    ...CANOPY_POSTS.map(([x, z]) => circle(x, z, 0.04)),
    ...SHADES.map(([x, z]) => circle(x, z, 0.04)),
    ...LAMPS.map(([x, z]) => circle(x, z, 0.04)),
];

// Paved in front of the boarding bay, where nothing grows.
export const AUTOPIA_PAD = PAD;
