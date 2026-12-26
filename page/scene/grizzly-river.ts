import { BoxGeometry, CylinderGeometry, TorusGeometry } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { WALL } from './architecture';
import { guestGround } from './coaster-lattice';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addDeck, addPiles, addStrip, pairsAcross, type DeckLook } from './raised-deck';
import { addBoulder, addButte, type RockPaint } from './rock-shapes';
import { slopes, wedge } from './shapes';
import { addBents, addFence, addPlanks, addTimber, mitred, raise, spaced } from './timber';
import type { Line } from './timber';
import { MOUNTAIN_ROAD, RIVER_EXIT, SCENIC_ROUTE, VIEWPOINT } from './waterfront-ways';

const [LOG, PLANK, WATER, FOAM] = ['#8a4a2a', '#a08058', '#5fa8a8', '#dcece8'];
const WEATHERED = '#8a8478';
const CANYON: RockPaint = {
    side: '#b98a60',
    ledge: '#cfa67c',
    shade: '#8a6242',
    streaks: ['#b98a60', '#c69a70', '#a87c56', '#b5a690'],
};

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
    addDeck(put, SCENIC_ROUTE, { ...LOGS, deck: '#a8766a' });
    for (const way of [MOUNTAIN_ROAD, VIEWPOINT]) {
        addPiles(put, way, { colour: LOG, gap: 0.5, radius: 0.035, above: -0.05 });
    }
    addPiles(put, SCENIC_ROUTE, { colour: LOG, gap: 0.6, radius: 0.03, above: -0.05 });
    // Slanting log struts under the span over the river
    const [west, east] = [
        [-15.75, 16.45],
        [-14.95, 16.52],
    ] as const;
    for (const side of [-0.17, 0.17]) {
        for (const [from, to] of [
            [west, east],
            [east, west],
        ] as const) {
            const middle = (from[0] * 0.55 + to[0] * 0.45) as number;
            addTimber(
                put,
                LOG,
                [from[0], 0.02, from[1] + side],
                [middle, 0.22, 16.48 + side],
                0.04,
            );
        }
    }
}

// Boulders on the river's banks, beside the piles of Mountain Road and its viewpoint.
const BANKS = [
    [-15.62, 15.42, 0.24],
    [-16.3, 14.05, 0.3],
    [-15.3, 14.2, 0.22],
    [-14.95, 15.95, 0.2],
    [-13.6, 15.5, 0.24],
    [-13.95, 14.75, 0.2],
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

// The conveyor that lifts the rafts up to the mountain, on timber bents.
export const LIFT: Line = [
    // Its foot is under the river's water, where the rafts float on to it
    [-19.5, -0.01, 24.44],
    [-17.26, 0.3, 24.62],
    [-10.35, 1.42, 25.03],
];
const LIFT_WIDTH = 0.4;

function addRaft(put: Put, [x, y, z]: readonly [number, number, number]): void {
    put(new CylinderGeometry(0.14, 0.12, 0.08, 10), '#2a2a2c', [x, y + 0.05, z]);
    put(new TorusGeometry(0.13, 0.035, 5, 10).rotateX(Math.PI / 2), '#c8502a', [x, y + 0.08, z]);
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
    const rafts = spaced(LIFT, 1.7).slice(1, -1);
    rafts.forEach((at) => addRaft(put, at));
    // The rock at the top, which the river runs into
    addButte(put, [-9.75, 25.05], [1.5, 1.3], [0, 1.5], CANYON);
    put(new BoxGeometry(0.06, 0.3, 0.34), '#3a3028', [-10.36, 1.56, 25.03]);
    addButte(put, [-9.7, 25.05], [1.1, 1], [1.4, 2.1], CANYON);
}

// The trough that carries the river over Washout Falls, between two rocks.
const AQUEDUCT: Line = [
    [-12.62, 0.62, 16.95],
    [-12.8, 0.66, 16.25],
    [-12.78, 0.66, 15.71],
    [-12.5, 0.7, 15.1],
];

function addAqueduct(put: Put): void {
    addPlanks(put, LOG, AQUEDUCT, 0.42, 0.06);
    addStrip(put, WATER, raise(AQUEDUCT, 0.035), 0.32);
    for (const side of [1, -1]) {
        addPlanks(put, '#7a5a3c', raise(mitred(AQUEDUCT, side * 0.2), 0.1), 0.035, 0.12);
    }
    addButte(put, [-12.5, 17.3], [0.75, 0.7], [0, 0.82], CANYON);
    addButte(put, [-12.35, 14.72], [0.8, 0.75], [0, 0.95], CANYON);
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
        },
    );
    // Water that spills over the side
    put(new BoxGeometry(0.03, 0.62, 0.3), FOAM, [-13.04, 0.36, 16]);
}

export const MILL = { x: -14.72, z: 22.98 } as const;

// Eureka Gold and Timber Company, a tall yellow mill with a rusty paddle wheel on its side.
function addMill(pieces: Pieces): void {
    const put = pieces.group(MILL.x, MILL.z);
    const [yellow, rust, green] = ['#d99a2b', '#5a3a2a', '#4a5a50'];
    put(new BoxGeometry(0.8, 1.2, 0.84), yellow, [0, 0.6, 0], undefined, WALL.ribs);
    put(wedge(0.94, 0.44, 0.96), green, [0, 1.2, 0]);
    put(wedge(0.78, 0.36, 0.98), yellow, [0, 1.2, 0], undefined, WALL.ribs);
    for (const [x, y] of [
        [-0.2, 0.9],
        [0.2, 0.9],
        [0, 1.3],
        [0.2, 0.5],
        [-0.2, 0.5],
    ] as const) {
        for (const face of [-0.43, 0.43]) {
            const deep = y > 1.2 ? face * 1.15 : face;
            put(new BoxGeometry(0.16, 0.2, 0.03), '#3f6a4a', [x, y, deep]);
            put(new BoxGeometry(0.11, 0.14, 0.05), '#2f3a3c', [x, y, deep]);
        }
    }
    // The lookout on its roof
    for (const [x, z] of [
        [-0.13, -0.13],
        [0.13, -0.13],
        [-0.13, 0.13],
        [0.13, 0.13],
    ] as const) {
        put(new BoxGeometry(0.03, 0.5, 0.03), rust, [x, 1.68, z]);
    }
    put(new BoxGeometry(0.44, 0.03, 0.44), rust, [0, 1.9, 0]);
    put(new BoxGeometry(0.26, 0.24, 0.26), yellow, [0, 2.03, 0], undefined, WALL.ribs);
    put(slopes(0.4, 0.14, 0.4, 0.1), green, [0, 2.22, 0]);
    put(new CylinderGeometry(0.04, 0.045, 1.1, 7), '#232326', [0.32, 1.75, -0.28]);
    addPaddleWheel(put, rust);
}

function addPaddleWheel(put: Put, rust: string): void {
    const [x, y] = [-0.52, 0.66];
    for (const side of [-0.07, 0.07]) {
        put(new TorusGeometry(0.56, 0.03, 4, 20).rotateY(Math.PI / 2), rust, [x + side, y, 0]);
    }
    around(10, (angle) => {
        const [up, out] = [Math.cos(angle), Math.sin(angle)];
        addTimber(put, rust, [x, y, 0], [x, y + up * 0.55, out * 0.55], 0.03);
        put(new BoxGeometry(0.18, 0.1, 0.03), rust, [x, y + up * 0.6, out * 0.6], (paddle) => {
            paddle.rotation.x = angle;
        });
    });
    put(new CylinderGeometry(0.07, 0.07, 0.24, 8).rotateZ(Math.PI / 2), rust, [x, y, 0]);
}

export const TURNTABLE = { x: -15.2, z: 21.2, radius: 0.5 } as const;
// Rafts wait all round but on the side where guests come over the bridge.
const RAFTS = [0.9, 2.4, 5.2].map(
    (angle) => [Math.sin(angle) * 0.66, 0.02, Math.cos(angle) * 0.66] as const,
);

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
    for (const at of RAFTS) addRaft(put, at);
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
        placed({ ...MILL, turn: 0 }, [
            [-0.68, -0.5],
            [0.46, -0.5],
            [0.46, 0.5],
            [-0.68, 0.5],
        ]),
        circle(-9.75, 25.05, 0.85),
        circle(-12.5, 17.3, 0.45),
        circle(-12.35, 14.72, 0.48),
        circle(HEAD.x, HEAD.z, 0.3),
        circle(TURNTABLE.x, TURNTABLE.z, 0.13),
        ...RAFTS.map(([x, , z]) => circle(TURNTABLE.x + x, TURNTABLE.z + z, 0.18)),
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
    return [strip(LIFT, 0.24), strip(AQUEDUCT, 0.24)];
};
