import {
    BoxGeometry,
    CircleGeometry,
    ConeGeometry,
    CylinderGeometry,
    PlaneGeometry,
    RingGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    Vector3,
    type Object3D,
} from 'three';

import { addLetter } from './block-letters';
import { addBulbs, between, ringLine, star } from './ornament';
import { around, type Put } from './pieces';
import { band } from './shapes';
import { addFence, addTimber, type Point } from './timber';
import { pitch, shift, spin, type Whirl } from './whirl';

const TURN = Math.PI * 2;
const SIDES = [-1, 1] as const;
const [RED, CHROME, ORANGE, BRONZE] = ['#96242e', '#d6dde6', '#e2602a', '#8a6230'];
const WARM = '#ffd2a0';
const NOBODY = new Vector3(0, 0, 0);

const ROCKETS = 6;
const DECK = 0.42;
const [FRAME_HIGH, FRAME_OUT, CABLE] = [2.72, 0.86, 2.11];
const SPEED = TURN / 9;

const tip = (turn: number, out: number, y: number): Point => [
    Math.sin(turn) * out,
    y,
    Math.cos(turn) * out,
];

// The six trussed arms at the top, which the rockets hang from, joined tip to tip.
function zephyrFrame(put: Put): void {
    around(ROCKETS, (angle) => {
        const next = angle + TURN / ROCKETS;
        const [end, high] = [tip(angle, FRAME_OUT, FRAME_HIGH), FRAME_HIGH + 0.17];
        const [low, top] = [tip(angle, 0.08, FRAME_HIGH - 0.13), tip(angle, 0.05, high)];
        addTimber(put, RED, low, end, 0.026);
        addTimber(put, RED, top, end, 0.026);
        const webs = [0.18, 0.36, 0.54, 0.74].map((share, i) => {
            const from = i % 2 ? low : top;
            const at = (k: 0 | 1 | 2) => from[k] + (end[k] - from[k]) * share;
            return [at(0), at(1), at(2)] as const;
        });
        webs.slice(1).forEach((web, i) => addTimber(put, RED, webs[i] ?? web, web, 0.014));
        addTimber(put, RED, end, tip(next, FRAME_OUT, FRAME_HIGH), 0.03);
        addTimber(put, RED, tip(angle, 0.44, high - 0.09), tip(next, 0.44, high - 0.09), 0.016);
        const rim = between(end, tip(next, FRAME_OUT, FRAME_HIGH), 7).slice(1);
        addBulbs(
            put,
            rim.map(([x, y, z]) => [x, y + 0.022, z] as const),
            WARM,
            0.011,
        );
        const arm = between(top, end, 6).slice(1, -1);
        addBulbs(
            put,
            arm.map(([x, y, z]) => [x, y + 0.02, z] as const),
            WARM,
            0.011,
        );
    });
    put(new CylinderGeometry(0.075, 0.1, 0.32, 8), RED, [0, FRAME_HIGH + 0.02, 0]);
    // A slim silver spire
    put(new CylinderGeometry(0.03, 0.06, 0.1, 8), CHROME, [0, FRAME_HIGH + 0.22, 0]);
    put(new SphereGeometry(0.034, 8, 5), CHROME, [0, FRAME_HIGH + 0.29, 0]);
    put(new ConeGeometry(0.02, 0.26, 6), CHROME, [0, FRAME_HIGH + 0.43, 0]);
}

const ROWS = Array.from({ length: 6 }, (_, i) => -0.17 + i * 0.065);
const HULL = 0.086;
// Everything on a rocket is measured from the middle of its hull, which points along +x.
const at = (x: number, y: number, z = 0): Point => [x, y - CABLE, z];

// Curved like a shark's fin, with portholes that show the sky.
function addFin(put: Put, up: number): void {
    const line = (points: readonly (readonly [number, number])[], z: number) =>
        points.map(([x, y]) => at(x, y * up, z));
    const [front, back] = [
        [
            [-0.17, 0.055],
            [-0.235, 0.12],
            [-0.31, 0.142],
            [-0.41, 0.17],
        ],
        [
            [-0.26, 0.03],
            [-0.295, 0.055],
            [-0.34, 0.1],
            [-0.41, 0.168],
        ],
    ] as const;
    put(band(line(front, 0), line(back, 0)), BRONZE, [0, 0, 0]);
    for (const side of SIDES) {
        put(new CircleGeometry(0.02, 9), CHROME, at(-0.255, 0.088 * up, side * 0.003));
        put(new CircleGeometry(0.013, 9), '#8fb6d2', at(-0.255, 0.088 * up, side * 0.006));
        put(new CircleGeometry(0.017, 9), '#8fb6d2', at(-0.308, 0.106 * up, side * 0.004));
    }
}

// A bullet of polished steel with six open rows, each behind an orange rib.
function zephyrRocket(put: Put): void {
    const nose = new SphereGeometry(HULL, 9, 5, 0, TURN, 0, Math.PI / 2).rotateZ(-Math.PI / 2);
    put(nose.scale(1.75, 1, 1), CHROME, at(0.19, 0));
    put(new SphereGeometry(0.018, 6, 4), '#f0f3f6', at(0.345, 0));
    put(new CylinderGeometry(HULL, 0.026, 0.17, 9).rotateZ(-Math.PI / 2), CHROME, at(-0.287, 0));
    put(new ConeGeometry(0.024, 0.08, 7).rotateZ(Math.PI / 2), '#7a3a30', at(-0.41, 0));
    const belly = new CylinderGeometry(HULL, HULL, 0.4, 8, 1, true, Math.PI / 2, Math.PI);
    put(belly.rotateX(Math.PI / 2).rotateY(Math.PI / 2), CHROME, at(-0.005, 0));
    put(new BoxGeometry(0.39, 0.012, 0.15), '#5a4038', at(-0.005, -0.03));
    for (const x of [...ROWS, 0.222]) {
        const rib = new CylinderGeometry(HULL * 1.02, HULL * 1.02, 0.014, 10).rotateZ(Math.PI / 2);
        put(rib.scale(1, 1.18, 1), ORANGE, at(x - 0.02, 0.022));
    }
    for (const x of ROWS) {
        for (const side of SIDES)
            put(new BoxGeometry(0.036, 0.075, 0.006), '#e4e9ee', at(x, -0.012, side * HULL));
    }
    addFin(put, 1);
    addFin(put, -0.62);
    for (const side of SIDES) {
        put(new BoxGeometry(0.12, 0.006, 0.09), '#b8c0c8', at(-0.3, -0.005, side * 0.075));
        const float = new CylinderGeometry(0.014, 0.014, 0.44, 6).rotateZ(Math.PI / 2);
        put(float, '#b4bcc4', at(0.01, -0.105, side * 0.07));
        for (const x of [-0.15, 0, 0.15])
            addTimber(put, '#8c9199', at(x, -0.105, side * 0.07), at(x, -0.06, side * 0.03), 0.01);
        addBulbs(put, between(at(-0.17, -0.085, side * 0.082), at(0.17, -0.085, side * 0.082), 5));
    }
    addCables(put);
}

// Steel lines that fan out from the frame, the outer ones strung with bulbs.
function addCables(put: Put): void {
    for (const side of SIDES) {
        for (const x of [-0.225, 0.205]) {
            const [foot, top] = [at(x, 0.07, side * 0.06), [x * 0.5, 0, side * 0.02] as const];
            addTimber(put, '#7a3228', at(x, 0.03, side * 0.07), foot, 0.022);
            addTimber(put, '#8c9199', foot, top, 0.005);
            const inner = [x * 0.1, 0, side * 0.02] as const;
            addTimber(put, '#8c9199', foot, inner, 0.005);
            if (side > 0) addBulbs(put, between(foot, top, 16).slice(1, -1), WARM);
        }
    }
}

// Two guests in every row.
function zephyrRiders(put: Put): void {
    ROWS.forEach((x, i) => {
        SIDES.forEach((side, k) => {
            const shirt = ['#e8e4dc', '#3f6fb0', '#e0b040', '#4a8a5a', '#c84a7a'][(i * 2 + k) % 5];
            put(
                new BoxGeometry(0.026, 0.06, 0.042),
                shirt ?? CHROME,
                at(x + 0.01, 0.04, side * 0.036),
            );
            const head = new IcosahedronGeometry(0.0175, 0);
            put(head, i % 3 ? '#c99a78' : '#5a4032', at(x + 0.012, 0.09, side * 0.036));
        });
    });
}

const hang: Whirl['parts'][number]['pose'] = (out, i, { turned, power }) => {
    spin(out, (i / ROCKETS) * TURN + turned * SPEED);
    pitch(shift(out, 0, FRAME_HIGH, FRAME_OUT), -0.26 * power * power);
};

export const goldenZephyr: Whirl = {
    ride: 'Golden Zephyr',
    at: [-30.2, 34.8],
    reach: 3.2,
    top: 3.4,
    cycle: { run: 85, rest: 25, ramp: 10 },
    into: 30,
    parts: [
        {
            name: 'zephyr frame',
            count: 1,
            lit: true,
            draw: zephyrFrame,
            pose: (out, _, { turned }) => spin(out, turned * SPEED),
        },
        { name: 'zephyr rockets', count: ROCKETS, lit: true, draw: zephyrRocket, pose: hang },
        {
            name: 'zephyr riders',
            count: ROCKETS,
            draw: zephyrRiders,
            pose(out, i, beat) {
                hang(out, i, beat);
                if (beat.seconds === 0) out.scale(NOBODY);
            },
        },
    ],
};

const TOWER = { low: DECK, high: FRAME_HIGH - 0.1, foot: 0.2, head: 0.085, levels: 8 } as const;
const halfAt = (y: number) =>
    TOWER.foot + ((y - TOWER.low) / (TOWER.high - TOWER.low)) * (TOWER.head - TOWER.foot);

// One side of the tower, braced corner to corner, with its suns getting smaller as they climb.
function addTowerSide(put: Put, side: number): void {
    const { low, high, levels, foot, head } = TOWER;
    const [sin, cos] = [Math.sin(side), Math.cos(side)];
    const on = (across: number, y: number, out = 0): Point => {
        const half = halfAt(y);
        const far = half + out;
        return [cos * across * half + sin * far, y, -sin * across * half + cos * far];
    };
    const heights = Array.from({ length: levels + 1 }, (_, i) => {
        const share = i / levels;
        return low + (high - low) * share * (1.25 - 0.25 * share);
    });
    addTimber(put, RED, on(-1, low), on(-1, high), 0.036);
    heights.slice(1).forEach((y, i) => {
        const below = heights[i] ?? low;
        addTimber(put, RED, on(-1, below), on(1, y), 0.016);
        addTimber(put, RED, on(1, below), on(-1, y), 0.016);
        addTimber(put, RED, on(-1, y), on(1, y), 0.018);
        const middle = (below + y) / 2;
        const lowest = i === 0;
        const wide = lowest ? 0.115 : halfAt(middle) * 0.72;
        const tilt = Math.atan((head - foot) / (high - low));
        const facing = (out: number, size: number, colour: string, points = 14) =>
            put(star(points, size, 0.76), colour, on(0, middle, out), (sun) => {
                sun.rotation.set(tilt, side, 0, 'YXZ');
            });
        facing(0.024, wide, lowest ? '#ec7a2c' : '#e6dfc8');
        facing(0.03, wide * 0.4, lowest ? '#f8c04a' : '#a89c80', 8);
    });
    addBulbs(put, between(on(-1, low + 0.1, 0.02), on(-1, high, 0.02), 18), WARM, 0.011);
}

const RAYS = ['#ea6424', '#f6a02c', '#ea6424', '#f6a02c', '#4c5866'] as const;
const DISH = { inner: 0.24, outer: 0.58, low: 0.9, high: 1.02, rays: 20 } as const;

// The shallow dish of coloured rays that guests see from all over the bay.
function addDish(put: Put): void {
    const { inner, outer, low, high, rays } = DISH;
    const [near, far] = [ringLine(inner, low, rays), ringLine(outer, high, rays)];
    for (let i = 0; i < rays; i++) {
        const ray = band(near.slice(i, i + 2), far.slice(i, i + 2));
        put(ray, RAYS[Math.floor(i % 5)] ?? RAYS[0], [0, 0, 0]);
    }
    for (const [reach, y] of [
        [inner, low],
        [outer, high],
    ] as const)
        put(new CylinderGeometry(reach + 0.008, reach + 0.008, 0.03, rays, 1, true), RED, [
            0,
            y,
            0,
        ]);
    addBulbs(put, ringLine(outer + 0.016, high, 24).slice(1), WARM, 0.011);
    around(8, (angle) => {
        const from = tip(angle, 0.13, low - 0.13);
        addTimber(put, RED, from, tip(angle, outer - 0.02, high - 0.012), 0.014);
    });
}

const FLOOR = 0.86;
const BRIM = 1.18;

// Riders board from an upper floor with a brim of steel mesh that flares out all round it.
function addDeck(put: Put): void {
    put(new CylinderGeometry(FLOOR, FLOOR, 0.05, 32), '#d9c4a8', [0, DECK - 0.025, 0]);
    put(new RingGeometry(0.62, 0.635, 32).rotateX(-Math.PI / 2), '#3f74b8', [0, DECK + 0.006, 0]);
    put(new RingGeometry(0.8, 0.86, 32).rotateX(-Math.PI / 2), '#e0b83a', [0, DECK + 0.006, 0]);
    const [near, far] = [ringLine(FLOOR, DECK - 0.012, 32), ringLine(BRIM, DECK + 0.045, 32)];
    put(band(near, far), '#8a949c', [0, 0, 0]);
    put(new CylinderGeometry(BRIM + 0.01, BRIM + 0.01, 0.028, 32, 1, true), '#ece4d2', [
        0,
        DECK + 0.05,
        0,
    ]);
    around(16, (angle) => {
        const root = tip(angle, 0.6, DECK - 0.085);
        addTimber(put, RED, root, tip(angle, BRIM, DECK + 0.028), 0.026);
        addTimber(put, '#6d94b4', tip(angle, FLOOR, DECK), tip(angle, BRIM, DECK + 0.055), 0.014);
    });
    addFence(put, ringLine(0.4, DECK, 14), {
        colour: '#4f7fa8',
        height: 0.1,
        bars: 2,
        gap: 0.2,
        thick: 0.01,
    });
    // Below it a curved wall, and the red steel that carries everything
    const wall = new CylinderGeometry(0.62, 0.66, DECK - 0.05, 16, 1, true, -0.9, 3.7);
    put(wall, '#c6b59c', [0, (DECK - 0.05) / 2, 0]);
    put(new CylinderGeometry(0.3, 0.3, DECK - 0.05, 10, 1, true), '#54443e', [0, 0.185, 0]);
    around(8, (angle) => {
        const [x, , z] = tip(angle + 0.2, 0.76, 0);
        put(new CylinderGeometry(0.022, 0.022, 0.37, 6, 1, true), RED, [x, 0.185, z]);
    });
}

// Big silver letters round the brim, towards the way in from the north.
function addSign(put: Put): void {
    const letters = [...'ZEPHYR'];
    letters.forEach((letter, i) => {
        const angle = Math.PI - ((letters.length - 1) / 2 - i) * 0.125;
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        const reach = BRIM + 0.03;
        const place: Put = (geometry, colour, spot, adjust, windows) => {
            const [x, y, z] = spot;
            const moved = [cos * x + sin * (reach + z), y, -sin * x + cos * (reach + z)] as const;
            const turned = (piece: Object3D) => {
                adjust?.(piece);
                piece.rotation.order = 'YXZ';
                piece.rotation.y = angle;
            };
            put(geometry, colour, moved, turned, windows);
        };
        place(new PlaneGeometry(0.15, 0.03), '#3f6ea8', [0, DECK + 0.045, -0.012]);
        addLetter(place, letter, DECK - 0.05, {
            colour: '#f0f3f8',
            height: 0.11,
            thick: 0.024,
            flat: true,
            glow: true,
        });
    });
}

// Golden Zephyr's tower and platform, which its rockets fly round.
export function zephyrTower(put: Put): void {
    addDeck(put);
    for (let side = 0; side < 4; side++) addTowerSide(put, (side * TURN) / 4 + 0.4);
    addDish(put);
    addSign(put);
}
