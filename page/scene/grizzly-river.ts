import { BoxGeometry, ConeGeometry, CylinderGeometry, OctahedronGeometry } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { guestGround } from './coaster-lattice';
import { WALL } from './architecture';
import { addMill, millFootprint } from './eureka-mill';
import { addRapids, AQUEDUCT, CANYON, LIFT, rapidsRoofs } from './grizzly-rapids';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addDeck, addPiles, addStrip, pairsAcross, type DeckLook } from './raised-deck';
import { addBoulder, addButte } from './rock-shapes';
import { wedge } from './shapes';
import { addBents, addFence, addPlanks, addTimber, mitred, raise, spaced } from './timber';
import type { Line } from './timber';
import { MOUNTAIN_ROAD, RIVER_EXIT, SCENIC_ROUTE, VIEWPOINT } from './waterfront-ways';

const [LOG, PLANK, WATER, FOAM] = ['#8a4a2a', '#a08058', '#5fa8a8', '#dcece8'];
const WEATHERED = '#8a8478';
const LOGS: DeckLook = {
    deck: PLANK,
    side: LOG,
    thick: 0.05,
    fence: { colour: LOG, height: 0.14, bars: 2, gap: 0.24, thick: 0.018 },
};

function addRoadBridges(put: Put): void {
    addDeck(put, MOUNTAIN_ROAD, { ...LOGS, open: [[-14.55, 16.68, 0.42]] });
    const view = { ...VIEWPOINT, line: [...VIEWPOINT.line, [-14.42, 14.7] as const] };
    addDeck(put, view, { ...LOGS, lift: 0.004, open: [[-14.5, 16.6, 0.36]] });
    const end: Line = [
        [-14.32, VIEWPOINT.rise, 14.81],
        [-14.52, VIEWPOINT.rise, 14.59],
    ];
    addFence(put, end, { colour: LOG, height: 0.14, bars: 2, gap: 0.24, thick: 0.018 });
    addDeck(put, RIVER_EXIT, LOGS);
    addDeck(put, SCENIC_ROUTE, { ...LOGS, deck: '#8d7d70' });
    for (const way of [MOUNTAIN_ROAD, VIEWPOINT]) {
        addPiles(put, way, { colour: LOG, gap: 0.5, radius: 0.035, above: -0.05 });
    }
    addPiles(put, SCENIC_ROUTE, { colour: LOG, gap: 0.6, radius: 0.03, above: -0.05 });
}

// Boulders on the river's banks, beside the piles of Mountain Road and its viewpoint.
const BANKS = [
    [-15.36, 15.26, 0.2],
    [-16.3, 14.05, 0.3],
    [-15.3, 14.2, 0.22],
    [-14.95, 15.95, 0.2],
    [-13.6, 15.5, 0.24],
    [-14.2, 14.98, 0.18],
    [-13.55, 17.25, 0.24],
    [-15.1, 17.3, 0.2],
    [-14.7, 17.75, 0.18],
    [-13.45, 18.3, 0.22],
    [-14.65, 18.25, 0.2],
] as const;

export const ROOF_POSTS = [0.2, 0.56] as const;

// A shingled roof over the middle of the bridge out of the ride.
function addCoveredBridge(put: Put): void {
    for (const [x, z] of pairsAcross(RIVER_EXIT, ROOF_POSTS, 0.03)) {
        put(new CylinderGeometry(0.02, 0.022, 0.66, 6), LOG, [x, 0.33, z]);
    }
    put(wedge(0.5, 0.2, 0.95), '#5a5a48', [-15.98, 0.66, 18.58], (roof) => {
        roof.rotation.y = Math.PI / 2 - 0.19;
    });
}

const LIFT_WIDTH = 0.4;

// Bare lamps on poles beside the lift, by how far along it they stand.
const LIFT_LAMPS = [0.3, 0.6, 0.9] as const;
function addLiftLamp(put: Put, share: number): void {
    const edge = mitred(LIFT, LIFT_WIDTH / 2);
    const [from, to] = [edge.at(0), edge.at(-1)];
    if (!from || !to) return;
    const [x, y, z] = [0, 1, 2].map(
        (axis) => (from[axis] ?? 0) * (1 - share) + (to[axis] ?? 0) * share,
    );
    const [foot, top] = [(y ?? 0) + 0.05, (y ?? 0) + 0.5];
    addTimber(put, '#3a3028', [x ?? 0, foot, z ?? 0], [x ?? 0, top, z ?? 0], 0.02);
    const lamp = new OctahedronGeometry(0.03);
    put(lamp, '#fff0d0', [x ?? 0, top + 0.01, z ?? 0], undefined, WALL.neon);
}

function addLift(put: Put, map: ResortMap): void {
    addPlanks(put, WEATHERED, LIFT, LIFT_WIDTH, 0.05);
    addStrip(put, '#4f6f70', raise(LIFT, 0.012), LIFT_WIDTH - 0.1);
    for (const side of [1, -1]) {
        const edge = mitred(LIFT, side * (LIFT_WIDTH / 2));
        addPlanks(put, WEATHERED, raise(edge, 0.12), 0.03, 0.12);
        addPlanks(put, '#8b9094', raise(edge, 0.2), 0.03, 0.03);
    }
    const guests = guestGround(
        map,
        LIFT.map(([x, y, z]) => ({ x, y, z })),
    );
    addBents(put, raise(LIFT, -0.05), {
        colour: WEATHERED,
        width: LIFT_WIDTH + 0.02,
        gap: 0.52,
        thick: 0.04,
        stands: (x, z) =>
            [-0.25, 0, 0.25].every((dx) => [-0.25, 0, 0.25].every((dz) => !guests(x + dx, z + dz))),
    });
    LIFT_LAMPS.forEach((share) => addLiftLamp(put, share));
    // The rock that the river starts out from, which holds up the end of the trough
    addButte(put, [-9.88, 25.05], [1.1, 1.15], [0, 1.2], CANYON);
}

function addAqueduct(put: Put): void {
    addPlanks(put, LOG, AQUEDUCT, 0.42, 0.06);
    addStrip(put, WATER, raise(AQUEDUCT, 0.035), 0.32);
    for (const side of [1, -1]) {
        addPlanks(put, '#7a5a3c', raise(mitred(AQUEDUCT, side * 0.2), 0.1), 0.035, 0.12);
    }
    addButte(put, [-12.3, 14.5], [0.7, 0.6], [0, 0.95], CANYON);
    addBents(
        put,
        raise(
            [AQUEDUCT[1] ?? AQUEDUCT[0], AQUEDUCT[2] ?? AQUEDUCT[0]].flatMap((p) => (p ? [p] : [])),
            -0.06,
        ),
        {
            colour: LOG,
            width: 0.38,
            gap: 0.5,
            thick: 0.045,
            // The foot of the falls passes underneath
            stands: (_, z) => z > 16,
        },
    );
    // Water that spills over the side
    put(new BoxGeometry(0.03, 0.62, 0.3), FOAM, [-13.04, 0.36, 16]);
}

export const TURNTABLE = { x: -15.2, z: 21.2, radius: 0.5 } as const;
const AWNING = 0.98;
function addTurntable(pieces: Pieces): void {
    const put = pieces.group(TURNTABLE.x, TURNTABLE.z);
    const { radius } = TURNTABLE;
    put(new CylinderGeometry(radius, radius, 0.05, 20), '#7a5c40', [0, 0.03, 0]);
    around(8, (angle) => {
        put(
            new BoxGeometry(0.02, 0.012, radius * 0.9),
            '#5a4230',
            [Math.sin(angle) * radius * 0.5, 0.052, Math.cos(angle) * radius * 0.5],
            (seam) => {
                seam.rotation.y = angle;
            },
        );
    });
    put(new CylinderGeometry(0.1, 0.12, 0.12, 8), LOG, [0, 0.1, 0]);
    // An eight-sided awning round a higher roof, on one mast
    put(new CylinderGeometry(0.035, 0.05, 0.8, 8), LOG, [0, 0.5, 0]);
    put(new CylinderGeometry(0.42, AWNING, 0.08, 8), '#dccfb4', [0, 0.45, 0]);
    put(new CylinderGeometry(0.36, 0.36, 0.2, 8), '#5a4a3c', [0, 0.58, 0]);
    put(new CylinderGeometry(0.04, 0.46, 0.2, 8), '#8d8480', [0, 0.77, 0]);
    put(new ConeGeometry(0.03, 0.2, 6), LOG, [0, 0.95, 0]);
}

// The platform of logs and stones at the head of the Scenic Route.
const HEAD = { x: -20.12, z: 20.95 } as const;

export function addGrizzlyRiver(pieces: Pieces, map: ResortMap): void {
    const put = pieces.group(0, 0);
    addRoadBridges(put);
    addCoveredBridge(put);
    for (const [x, z, size] of BANKS) addBoulder(put, [x, z], size, CANYON);
    addLift(put, map);
    addAqueduct(put);
    addRapids(pieces);
    addMill(pieces);
    addTurntable(pieces);
    addButte(put, [HEAD.x, HEAD.z], [0.5, 0.4], [0, 0.22], { ...CANYON, side: '#9a968c' });
    const rail: Line = [
        [-13.1, 0, 23.75],
        [-13.35, 0, 24.3],
    ];
    addFence(put, rail, { colour: LOG, height: 0.13, gap: 0.2, thick: 0.016 });
}

export const riverRideFootprints = (map: ResortMap): readonly Flat[] => {
    const guests = guestGround(
        map,
        LIFT.map(([x, y, z]) => ({ x, y, z })),
    );
    return [
        millFootprint(),
        circle(-9.88, 25.05, 0.62),
        circle(-12.3, 14.5, 0.42),
        circle(HEAD.x, HEAD.z, 0.3),
        circle(TURNTABLE.x, TURNTABLE.z, 0.13),
        // The end of the viewpoint, past which the map's path runs on
        circle(-14.34, 14.94, 0.17),
        circle(-14.48, 14.72, 0.06),
        ...BANKS.map(([x, z, size]) => circle(x, z, size)),
        ...pairsAcross(RIVER_EXIT, ROOF_POSTS, 0.03).map(([x, z]) => circle(x, z, 0.03)),
        ...spaced(LIFT, 0.4)
            .filter(([x, , z]) => !guests(x, z))
            .map(([x, , z]) => circle(x, z, 0.24)),
    ];
};
export const riverRideRoofs = (): readonly Flat[] => {
    const strip = (line: Line, half: number) =>
        [...mitred(line, half), ...mitred(line, -half).toReversed()].flatMap(([x, , z]) => [x, z]);
    return [
        circle(TURNTABLE.x, TURNTABLE.z, AWNING),
        strip(LIFT, 0.24),
        strip(AQUEDUCT, 0.24),
        ...rapidsRoofs(),
    ];
};
