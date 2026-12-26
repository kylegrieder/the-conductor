import { BoxGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import type { Put } from './pieces';
import { climb, POOH_BRIDGE, TRAIL_BRIDGE, type RaisedWay } from './raised-ways';
import { placed } from './outline';
import { addBents, addFence, addPlanks, beside, spaced, type Line } from './timber';

const [PLANK, LOG, WORN] = ['#8a7058', '#6b4f38', '#8a7a64'];
const [DARK, ROPE, STONE] = ['#4a3a2e', '#a3926f', '#a5937a'];
// As high as the plain bridges in bridges.ts, whose walkers keep to the ground.
const LEVEL = 0.055;

export interface LevelBridge {
    readonly name: string;
    readonly line: Line;
    readonly width: number;
}

const level = (name: string, width: number, ...flat: readonly number[]): LevelBridge => ({
    name,
    width,
    line: flat.flatMap((x, i) => (i % 2 ? [] : [[x, LEVEL, flat[i + 1] ?? 0] as const])),
});

export const GATE_BRIDGE = level('Frontierland’s gate bridge', 0.6, -4.62, -33.3, -4.08, -33.3);
// The two ends of the raft crossing, and the gangway to the Mark Twain.
export const DOCKS: readonly LevelBridge[] = [
    level('the raft dock', 0.42, -23.35, -28.2, -23.15, -28.62, -23.72, -29.22, -23.95, -29.34),
    level('the raft dock on the island', 0.5, -20.96, -31.42, -21.42, -31.32, -21.72, -31.18),
    level('the Mark Twain’s gangway', 0.4, -15.05, -35, -15.42, -35),
];
// Big Thunder Mountain's boardwalks: the way out of its station, and the catwalk under its track.
export const BOARDWALKS: readonly LevelBridge[] = [
    level(
        'the station’s boardwalk',
        0.3,
        -11.35,
        -38.12,
        -10.85,
        -38.35,
        -10.35,
        -38.95,
        -10.3,
        -39.25,
        -10.62,
        -39.75,
    ),
    {
        name: 'the catwalk under the track',
        width: 0.28,
        // It steps up over the foot of the rock
        line: [
            [-14.92, 0.12, -41.38],
            [-14.7, 0.24, -41.25],
            [-14.44, 0.29, -41.11],
            [-14.14, 0.29, -40.95],
            [-13.96, 0.2, -40.85],
        ],
    },
];

// The way along Smuggler's Cove, on planks with rope beside them.
export const COVE_WALK = level('the cove’s plank walk', 0.2, -21.24, -34, -21.48, -35.4);

// The little arch in Critter Country where people race sticks.
export const POOH_STIX: Line = deckOf(POOH_BRIDGE);

// The barrel bridge and the plank walks over Smuggler's Cove.
export const BARREL_BRIDGE: Line = [
    [-23.06, 0.075, -38.44],
    [-22.4, 0.07, -38.5],
    [-21.95, 0.07, -38.5],
    [-21.34, 0.075, -38.42],
];

// The steps from each end of the suspension bridge down to the nearest path.
export const LANDINGS = [
    { from: [-21.76, -36.52], to: [-21.95, -36.24], high: 0.34 },
    { from: [-19.52, -37.98], to: [-19.13, -38.02], high: 0.48 },
] as const;
const LANDING = 0.17;

// The suspension bridge, which hangs lowest in its middle.
export const SUSPENSION: Line = Array.from({ length: 11 }, (_, i) => {
    const share = i / 10;
    const sag = 0.2 * 4 * share * (1 - share);
    return [-21.62 + 1.93 * share, 0.34 + 0.14 * share - sag, -36.62 - 1.27 * share];
});

// The deck of a raised way with one straight leg, at the height that guests cross it.
function deckOf(way: RaisedWay): Line {
    const { line, rise } = way;
    const [[ax, az] = [0, 0], [bx, bz] = [0, 0]] = line;
    const flat = spaced(
        line.map(([x, z]) => [x, rise, z]),
        0.1,
    );
    const total = flat.length - 1;
    const length = Math.hypot(bx - ax, bz - az);
    return flat.map(([x, , z], i) => [x, climb(way, (i / total) * length, length), z]);
}

export const trailDeck = (): Line => deckOf(TRAIL_BRIDGE);

function addGateBridge(put: Put): void {
    const { line, width } = GATE_BRIDGE;
    addPlanks(put, PLANK, line, width, 0.05);
    for (const side of [-1, 1]) {
        const edge = beside(line, side * (width / 2 - 0.02));
        addFence(put, edge, { colour: LOG, height: 0.14, gap: 0.27, thick: 0.02, braced: true });
    }
}

// A broad log deck, with fat logs for rails.
function addTrailBridge(put: Put): void {
    const deck = trailDeck();
    addPlanks(put, PLANK, deck, TRAIL_BRIDGE.width, 0.05);
    addBents(put, deck, { colour: LOG, width: 0.58, gap: 0.28, thick: 0.045 });
    for (const side of [-1, 1]) {
        const edge = beside(deck, (side * TRAIL_BRIDGE.width) / 2);
        addFence(put, edge, { colour: LOG, height: 0.13, bars: 2, gap: 0.24, thick: 0.024 });
    }
}

function addDocks(put: Put): void {
    for (const { line, width } of DOCKS) {
        addPlanks(put, WORN, line, width, 0.05);
        for (const side of [-1, 1]) {
            const edge = beside(line, side * (width / 2 - 0.015));
            addFence(put, edge, { colour: DARK, height: 0.12, bars: 2, gap: 0.2, thick: 0.013 });
            for (const [x, , z] of edge) {
                put(new CylinderGeometry(0.024, 0.024, 0.24, 6), DARK, [x, 0.1, z]);
            }
        }
    }
    for (const { line, width } of BOARDWALKS) {
        addPlanks(put, '#6a5340', line, width, 0.04);
        const edge = beside(line, -width / 2);
        addFence(put, edge, { colour: DARK, height: 0.12, bars: 2, gap: 0.22, thick: 0.016 });
    }
}

// Rope netting between posts, which looks like close bars from this far away.
const netting = (put: Put, line: Line, width: number): void => {
    for (const side of [-1, 1]) {
        const edge = beside(line, (side * width) / 2);
        addFence(put, edge, { colour: ROPE, height: 0.12, bars: 3, gap: 0.12, thick: 0.01 });
    }
};

function addBarrelBridge(put: Put): void {
    addPlanks(put, WORN, BARREL_BRIDGE, 0.17, 0.025);
    netting(put, BARREL_BRIDGE, 0.17);
    for (const [x, , z] of spaced(BARREL_BRIDGE, 0.17)) {
        const barrel = new CylinderGeometry(0.035, 0.035, 0.27, 6).rotateX(Math.PI / 2);
        put(barrel, '#6b5138', [x, 0.03, z]);
    }
}

function addSuspensionBridge(put: Put): void {
    addPlanks(put, WORN, SUSPENSION, 0.17, 0.02);
    netting(put, SUSPENSION, 0.17);
    const [foot, head] = [SUSPENSION[0], SUSPENSION.at(-1)];
    if (!foot || !head) return;
    // Gallows at both ends, taller at the high one, each on its own landing
    for (const [[x, y, z], tall] of [
        [foot, 0.3],
        [head, 0.44],
    ] as const) {
        const ends = beside(
            [
                [x, y, z],
                [x + 1.93, y, z - 1.27],
            ],
            0.13,
        );
        const [px, , pz] = ends[0] ?? [x, y, z];
        for (const [gx, gz] of [
            [px, pz],
            [2 * x - px, 2 * z - pz],
        ] as const) {
            put(new CylinderGeometry(0.022, 0.026, y + tall, 6), DARK, [gx, (y + tall) / 2, gz]);
        }
        addPlanks(
            put,
            DARK,
            [
                [px, y + tall, pz],
                [2 * x - px, y + tall, 2 * z - pz],
            ],
            0.03,
            0.03,
        );
    }
    LANDINGS.forEach((landing) => addLanding(put, landing));
}

function addLanding(put: Put, { from, to, high }: (typeof LANDINGS)[number]): void {
    const [x, z] = from;
    const [dx, dz] = [to[0] - x, to[1] - z];
    const turn = Math.atan2(dx, dz);
    put(new BoxGeometry(LANDING * 2, high, LANDING * 2), STONE, [x, high / 2 - 0.01, z]);
    const steps = Math.round(high / 0.05);
    for (let i = 1; i < steps; i++) {
        const [share, top] = [i / steps, high * (1 - i / steps)];
        const tread = new BoxGeometry(0.2, top, Math.hypot(dx, dz) / steps + 0.01);
        put(tread.rotateY(turn), STONE, [x + dx * share, top / 2, z + dz * share]);
    }
}

// The landings of the suspension bridge, which stand on the ground.
export const bridgeFootprints = (): readonly Flat[] =>
    LANDINGS.map(({ from: [x, z] }) =>
        placed({ x, z, turn: 0 }, [
            [-LANDING, -LANDING],
            [LANDING, -LANDING],
            [LANDING, LANDING],
            [-LANDING, LANDING],
        ]),
    );

function addSmallBridges(put: Put): void {
    addPlanks(put, WORN, COVE_WALK.line, COVE_WALK.width, 0.04);
    netting(put, COVE_WALK.line, COVE_WALK.width);
    addPlanks(put, PLANK, POOH_STIX, POOH_BRIDGE.width, 0.03);
    for (const side of [-0.11, 0.11]) {
        const birch = { colour: '#d8cfbd', height: 0.11, gap: 0.14, thick: 0.014 };
        addFence(put, beside(POOH_STIX, side), birch);
    }
}

export function addRiverBridges(put: Put): void {
    addSmallBridges(put);
    addGateBridge(put);
    addTrailBridge(put);
    addDocks(put);
    addBarrelBridge(put);
    addSuspensionBridge(put);
}
