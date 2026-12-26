import { BoxGeometry, CylinderGeometry, TorusGeometry, Vector3 } from 'three';

import type { Flat } from '../map/types';
import { circle, placed } from './outline';
import type { Pieces, Put } from './pieces';
import { QUEUE_SPAN, RACE, roadPoint, roadPoints, TRUSS, type RoadPoint } from './racers-road';
import { DECK } from './racers-track';
import { band, wedge } from './shapes';
import { addTimber, spaced, type Point } from './timber';

const [STEEL, PALE_STEEL] = ['#8c9088', '#a3a89f'];
const STONE = '#b9986f';

const beside = ({ at, side, half }: RoadPoint, out: number, up: number): Point => {
    const { x, y, z } = at.clone().addScaledVector(side, Math.sign(out) * (half + Math.abs(out)));
    return [x, y + up, z];
};

// Rests both ends of a bridge on blocks of stone that reach the ground.
function addAbutments(put: Put, [from, to]: readonly [number, number]): void {
    [from - 0.06, to + 0.06].forEach((along) => {
        const { at, side, half } = roadPoint(RACE, along);
        const high = at.y - DECK;
        put(
            new BoxGeometry(half * 2 + 0.24, high, 0.16),
            STONE,
            [at.x, high / 2, at.z],
            (block) => {
                block.rotation.y = Math.atan2(side.x, side.z) - Math.PI / 2;
            },
        );
        for (const out of [0.05, -0.05]) {
            const [x, , z] = beside({ at, side, half, along }, out, 0);
            put(new BoxGeometry(0.2, high + 0.06, 0.2), '#a8895f', [x, high / 2, z]);
        }
    });
}

// How high the top chord stands over the deck at each joint.
const CHORD = [0, 0.3, 0.42, 0.47, 0.42, 0.3, 0];
const OUT = 0.07;

// The riveted truss that carries the upper straight over the queue.
function addTruss(put: Put): void {
    const joints = roadPoints(RACE, (TRUSS[1] - TRUSS[0]) / (CHORD.length - 1), ...TRUSS);
    for (const side of [1, -1]) {
        const foot = joints.map((point) => beside(point, OUT * side, 0));
        const head = joints.map((point, i) => beside(point, OUT * side, CHORD[i] ?? 0));
        foot.slice(1).forEach((to, i) => {
            const from = foot[i] ?? to;
            const [low, high] = [head[i] ?? from, head[i + 1] ?? to];
            const girder = (at: Point): Point => [at[0], at[1] - 0.05, at[2]];
            addTimber(put, '#7f8a80', girder(from), girder(to), 0.03, 0.17);
            addTimber(put, STEEL, low, high, 0.05, 0.06);
            // The diagonals lean towards the middle from both ends
            const inward = i < foot.length / 2 - 1;
            if (i > 0 && i < foot.length - 2) {
                addTimber(put, STEEL, inward ? low : from, inward ? to : high, 0.024, 0.03);
            }
        });
        joints.forEach((_, i) => {
            const [low, high] = [foot[i], head[i]];
            if (!low || !high) return;
            const { x, y, z } = new Vector3(...low);
            const plate = new BoxGeometry(0.13, 0.15, 0.045);
            const turn = Math.atan2(TRUSS_AHEAD.x, TRUSS_AHEAD.z) + Math.PI / 2;
            put(plate, '#8a958a', [x, y - 0.02, z], (piece) => {
                piece.rotation.y = turn;
            });
            if (!CHORD[i]) return;
            addTimber(put, STEEL, low, high, 0.032);
            put(
                new BoxGeometry(0.1, 0.09, 0.062),
                PALE_STEEL,
                [high[0], high[1], high[2]],
                (piece) => {
                    piece.rotation.y = turn;
                },
            );
        });
    }
    addOverhead(put, joints);
}
const TRUSS_AHEAD = RACE.curve.getTangentAt((TRUSS[0] + TRUSS[1]) / 2 / RACE.length);

// Struts from side to side over the cars, crossed between them.
function addOverhead(put: Put, joints: readonly RoadPoint[]): void {
    const tops = joints.map((point, i) =>
        [OUT, -OUT].map((out) => beside(point, out, CHORD[i] ?? 0)),
    );
    tops.forEach(([a, b], i) => {
        if (!a || !b || !CHORD[i]) return;
        addTimber(put, PALE_STEEL, a, b, 0.026);
        const [c, d] = tops[i + 1] ?? [];
        if (!c || !d || !CHORD[i + 1]) return;
        addTimber(put, PALE_STEEL, a, d, 0.018);
        addTimber(put, PALE_STEEL, b, c, 0.018);
    });
}

// Low rock parapets on the lane that crosses the queue nearer the station.
function addQueueSpan(put: Put): void {
    const points = roadPoints(RACE, 0.2, QUEUE_SPAN[0] - 0.1, QUEUE_SPAN[1] + 0.1);
    for (const out of [0.035, -0.035]) {
        const [low, high] = [-DECK - 0.03, 0.07].map((up) => points.map((p) => beside(p, out, up)));
        const outer = points.map((p) => beside(p, out * 2.6, 0.06));
        const under = points.map((p) => beside(p, out * 2.6, -DECK - 0.02));
        if (!low || !high) return;
        put(band(high, outer), '#d2a07a', [0, 0, 0]);
        put(band(outer, under), '#b9795a', [0, 0, 0]);
        put(band(under, low), '#8e553d', [0, 0, 0]);
        put(band(low, high), '#b9795a', [0, 0, 0]);
    }
}

// The pale concrete bridge above the waterfall, on one wide arch with little arches over it.
export const FALLS_BRIDGE = {
    from: [-7.93, 49.25],
    to: [-6.52, 51.06],
    y: 1.2,
    half: 0.075,
    // How far below the deck the feet of the arch are.
    drop: 0.66,
} as const;

function addFallsBridge(put: Put): void {
    const { from, to, y, half } = FALLS_BRIDGE;
    const [a, b] = [new Vector3(from[0], 0, from[1]), new Vector3(to[0], 0, to[1])];
    const side = b.clone().sub(a).normalize();
    side.set(-side.z, 0, side.x);
    const at = (share: number, up: number, out: number): Point => {
        const spot = a.clone().lerp(b, share).addScaledVector(side, out);
        return [spot.x, up, spot.z];
    };
    const steps = Array.from({ length: 13 }, (_, i) => i / 12);
    const arch = (share: number) => y - 0.1 - (FALLS_BRIDGE.drop - 0.1) * (2 * share - 1) ** 2;
    const line = (up: (share: number) => number, out: number) =>
        steps.map((share) => at(share, up(share), out));
    const [stone, shade] = ['#d9d4c6', '#b8b2a2'];
    const faces: readonly (readonly [Point[], Point[], string])[] = [
        [line(() => y, half), line(() => y, -half), stone],
        [line(() => y - 0.05, -half), line(() => y - 0.05, half), shade],
        [line(arch, half), line(arch, -half), shade],
        [line((s) => arch(s) - 0.06, -half), line((s) => arch(s) - 0.06, half), shade],
        ...[half, -half].flatMap((out): (readonly [Point[], Point[], string])[] => [
            [line(() => y + 0.08, out), line(() => y - 0.05, out), stone],
            [line(arch, out), line((s) => arch(s) - 0.06, out), stone],
        ]),
    ];
    faces.forEach(([near, far, colour]) => put(band(near, far), colour, [0, 0, 0]));
    steps.slice(1, -1).forEach((share) => {
        if (y - 0.05 - arch(share) < 0.07) return;
        for (const out of [half - 0.012, 0.012 - half]) {
            addTimber(put, stone, at(share, arch(share), out), at(share, y - 0.04, out), 0.022);
        }
    });
}

// Two stone pillars and an arched board over the way in to the queue.
export const GATEWAY = { x: 3.42, z: 43.18, turn: -0.79, half: 0.4 } as const;

function addGateway(pieces: Pieces): void {
    const { x, z, turn, half } = GATEWAY;
    const put = pieces.group(x, z, 1, { turn });
    for (const side of [-half, half]) {
        put(new BoxGeometry(0.15, 0.5, 0.15), STONE, [side, 0.25, 0]);
        put(new BoxGeometry(0.19, 0.05, 0.19), '#d2b78e', [side, 0.52, 0]);
        put(new CylinderGeometry(0.03, 0.045, 0.1, 6), '#e8dcae', [side, 0.6, 0]);
    }
    const arch = (radius: number, wide: number) =>
        new TorusGeometry(radius, wide, 4, 14, Math.PI * 0.62)
            .rotateZ(Math.PI * 0.19)
            .scale(1, 0.62, 1);
    put(arch(0.45, 0.075), '#2f3a3a', [0, 0.36, 0]);
    put(arch(0.54, 0.014), '#d9a640', [0, 0.36, 0.03]);
    put(arch(0.36, 0.012), '#d9a640', [0, 0.36, 0.03]);
    addSignCar(put);
}

// A plain red racing shape on the board.
function addSignCar(put: Put): void {
    put(new BoxGeometry(0.3, 0.06, 0.05), '#c0282c', [0, 0.5, 0.05]);
    put(new BoxGeometry(0.14, 0.05, 0.045), '#c0282c', [-0.02, 0.55, 0.05]);
    for (const side of [-0.09, 0.09]) {
        const wheel = new CylinderGeometry(0.028, 0.028, 0.06, 8).rotateX(Math.PI / 2);
        put(wheel, '#26282b', [side, 0.47, 0.055]);
    }
}

// The dark timber tank over the queue's spring, on four braced legs.
const WATER_TOWER = { x: 0.95, z: 48.24, leg: 0.15 } as const;

function addWaterTower(pieces: Pieces): void {
    const { x, z, leg } = WATER_TOWER;
    const put = pieces.group(x, z);
    const [frame, tank] = ['#5a4a3a', '#6e6458'];
    const high = 1.12;
    const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
    ] as const;
    corners.forEach(([sx, sz], i) => {
        const at = (up: number, [px, pz]: readonly [number, number] = [sx, sz]): Point => {
            const out = leg * (1 - 0.22 * (up / high));
            return [px * out, up, pz * out];
        };
        const next = corners[(i + 1) % 4];
        addTimber(put, frame, at(0), at(high), 0.035);
        for (const [low, top] of [
            [0.42, 0.76],
            [0.76, 1.1],
        ] as const) {
            addTimber(put, frame, at(low), at(low, next), 0.022);
            addTimber(put, frame, at(low), at(top, next), 0.016);
            addTimber(put, frame, at(low, next), at(top), 0.016);
        }
    });
    put(new BoxGeometry(0.42, 0.03, 0.42), frame, [0, high, 0]);
    put(new CylinderGeometry(0.19, 0.2, 0.36, 12), tank, [0, high + 0.2, 0]);
    for (const up of [0.08, 0.2, 0.32]) {
        put(new CylinderGeometry(0.206, 0.206, 0.014, 12, 1, true), '#3c332a', [0, high + up, 0]);
    }
    put(new CylinderGeometry(0.02, 0.24, 0.13, 12), '#7a5a42', [0, high + 0.44, 0]);
    put(new CylinderGeometry(0.17, 0.2, 0.05, 12), '#a3937d', [0.45, 0.025, 0.02]);
    put(new CylinderGeometry(0.15, 0.15, 0.01, 12), '#6fa3ad', [0.45, 0.055, 0.02]);
}

interface Shelter {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    readonly wide: number;
    readonly deep: number;
    readonly roof: string;
    readonly gable?: true;
}
// The queue's open roofs beside the middle lane.
const SHELTERS: readonly Shelter[] = [
    { x: -2.98, z: 47.98, turn: 0.56, wide: 0.95, deep: 0.8, roof: '#b96a50', gable: true },
    { x: -1.42, z: 47.86, turn: 0, wide: 1, deep: 0.62, roof: '#dcd8cc' },
];

function shelterPosts({ x, z, turn, wide, deep }: Shelter): readonly Point[] {
    const corners = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
    ].map(([sx = 0, sz = 0]) => [sx * (wide / 2 - 0.06), sz * (deep / 2 - 0.06)] as const);
    const flat = placed({ x, z, turn }, corners);
    return corners.map((_, i): Point => [flat[i * 2] ?? 0, 0, flat[i * 2 + 1] ?? 0]);
}

function addShelters(pieces: Pieces): void {
    const ground = pieces.group(0, 0);
    for (const shelter of SHELTERS) {
        const { x, z, turn, wide, deep, roof, gable } = shelter;
        const put = pieces.group(x, z, 1, { turn });
        for (const [px, , pz] of shelterPosts(shelter)) {
            addTimber(ground, '#6b5442', [px, 0, pz], [px, 0.44, pz], 0.045);
        }
        put(new BoxGeometry(wide, 0.05, deep), gable ? '#8a5a40' : '#c9805f', [0, 0.45, 0]);
        if (gable)
            put(wedge(deep + 0.1, 0.17, wide + 0.1).rotateY(Math.PI / 2), roof, [0, 0.47, 0]);
        else put(new BoxGeometry(wide - 0.08, 0.02, deep - 0.08), roof, [0, 0.48, 0]);
    }
    // The snack hut between them and the spring
    const hut = pieces.group(-0.32, 47.68);
    hut(new BoxGeometry(0.62, 0.4, 0.3), '#9a8468', [0, 0.2, 0]);
    hut(new BoxGeometry(0.72, 0.04, 0.42), '#8c8478', [0, 0.42, 0.02]);
}

export function addRacersBridges(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addAbutments(put, TRUSS);
    addAbutments(put, QUEUE_SPAN);
    addTruss(put);
    addQueueSpan(put);
    addFallsBridge(put);
    addGateway(pieces);
    addWaterTower(pieces);
    addShelters(pieces);
}

export function racersBridgeFootprints(): readonly Flat[] {
    const { x, z, turn, half } = GATEWAY;
    const pillars = [-half, half].map((side) =>
        placed({ x, z, turn }, [
            [side - 0.1, -0.1],
            [side + 0.1, -0.1],
            [side + 0.1, 0.1],
            [side - 0.1, 0.1],
        ]),
    );
    const blocks = [TRUSS, QUEUE_SPAN].flatMap(([from, to]) =>
        [from - 0.06, to + 0.06].flatMap((along) => {
            const { at, side, half: wide } = roadPoint(RACE, along);
            return spaced(
                [-wide - 0.14, wide + 0.14].map((out): Point => {
                    const spot = at.clone().addScaledVector(side, out);
                    return [spot.x, 0, spot.z];
                }),
                0.12,
            ).map(([px, , pz]) => circle(px, pz, 0.12));
        }),
    );
    const { x: tx, z: tz, leg } = WATER_TOWER;
    const tower = [tx - leg, tz - leg, tx + leg, tz - leg, tx + leg, tz + leg, tx - leg, tz + leg];
    return [
        ...pillars,
        ...blocks,
        tower.map((value, i) => value + Math.sign(value - (i % 2 ? tz : tx)) * 0.03),
        circle(tx + 0.45, tz + 0.02, 0.22),
        ...SHELTERS.flatMap(shelterPosts).map(([px, , pz]) => circle(px, pz, 0.04)),
        [-0.64, 47.52, 0.0, 47.52, 0.0, 47.85, -0.64, 47.85],
    ];
}

export const racersBridgeRoofs = (): readonly Flat[] =>
    SHELTERS.map(({ x, z, turn, wide, deep }) => {
        const [a, b] = [wide / 2 + 0.05, deep / 2 + 0.05];
        return placed({ x, z, turn }, [
            [-a, -b],
            [a, -b],
            [a, b],
            [-a, b],
        ]);
    });
