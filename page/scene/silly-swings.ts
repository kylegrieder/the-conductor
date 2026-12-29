import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    PlaneGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    Vector3,
    type Matrix4,
    type Object3D,
} from 'three';

import { addConductor } from './conductor';
import { addBulbs, between, ringLine } from './ornament';
import { around, type Put } from './pieces';
import { band } from './shapes';
import { addTimber, type Point } from './timber';
import { pitch, roll, shift, spin, type Whirl } from './whirl';

const TURN = Math.PI * 2;
const [RED, GOLD, CREAM, NAVY] = ['#c8262c', '#cfa550', '#f4ead0', '#1f3566'];

export const SWINGS = { x: -33.9, z: 38.2, deck: 0.42, core: 0.46 } as const;
const ROWS = [
    { count: 16, out: 0.6 },
    { count: 16, out: 0.46 },
    { count: 8, out: 0.32 },
] as const;
const CHAIRS = ROWS.reduce((sum, { count }) => sum + count, 0);
const SPEED = TURN / 7;
const [TOP_LOW, TOP_RISE, CHAIN] = [1.26, 0.34, 0.785];
const PANELS = 12;
const NOBODY = new Vector3(0, 0, 0);
const CROWN = { reach: 0.64, low: 0.1, high: 0.28, lean: 0.035 } as const;

// The canopy rises as it turns, and leans over so that the riders swoop.
function poseTop(out: Matrix4, turned: number, power: number): Matrix4 {
    const lean = 0.13 * power * power;
    const way = turned * 0.45;
    shift(out, 0, TOP_LOW + TOP_RISE * power, 0);
    pitch(out, lean * Math.cos(way));
    roll(out, lean * Math.sin(way));
    return spin(out, turned * SPEED);
}

// A storm under the canopy, with bulbs along the ribs that run into its trunk.
function addStorm(put: Put): void {
    const { reach, low } = CROWN;
    put(new CylinderGeometry(0.155, 0.1, 0.7, 16, 1, true), NAVY, [0, -0.33, 0]);
    put(new CylinderGeometry(0.175, 0.16, 0.05, 16, 1, true), '#2c4c8c', [0, 0, 0]);
    put(new CylinderGeometry(reach, 0.16, low, PANELS, 1, true), '#22375c', [0, low / 2, 0]);
    // What the storm has carried off
    around(9, (angle, i) => {
        const colour = ['#e8c060', '#f0ead8', '#d8583a'][i % 3] ?? CREAM;
        const at = [
            Math.sin(angle) * (0.15 - (i % 4) * 0.005),
            -0.12 - (i % 4) * 0.07,
            Math.cos(angle) * (0.15 - (i % 4) * 0.005),
        ];
        const [x = 0, y = 0, z = 0] = at;
        put(new PlaneGeometry(0.045, 0.026), colour, [x, y, z], (thing) => {
            thing.rotation.set(0, angle, i * 1.3);
        });
    });
    around(PANELS, (angle) => {
        const at = (out: number, y: number): Point => [
            Math.sin(angle) * out,
            y,
            Math.cos(angle) * out,
        ];
        addTimber(put, '#3a68a8', at(0.17, -0.035), at(0.63, 0.082), 0.026, 0.016);
        addBulbs(put, between(at(0.2, -0.042), at(0.6, 0.06), 6));
    });
}

const CREST = [
    0.01, 0.034, 0.042, 0.03, 0.036, 0.066, 0.078, 0.066, 0.036, 0.03, 0.042, 0.034, 0.01,
];

// A gilded frame round a scene of Mickey's band on its stage, one for each side of the crown.
function addPanel(put: Put, angle: number): void {
    const { low, high, lean } = CROWN;
    const [wide, tall] = [2 * 0.655 * Math.tan(Math.PI / PANELS), high - low];
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const tilt = Math.atan(lean / tall);
    const place = (across: number, up: number, out: number): Point => {
        const far = 0.64 + (lean * up) / tall + out;
        return [cos * across + sin * far, low + up, -sin * across + cos * far];
    };
    const flat = (w: number, h: number, colour: string, across: number, up: number, out: number) =>
        put(new PlaneGeometry(w, h), colour, place(across, up, out), (sheet: Object3D) => {
            sheet.rotation.set(tilt, angle, 0, 'YXZ');
        });
    flat(wide, tall, CREAM, 0, tall / 2, 0);
    flat(wide * 0.8, tall * 0.84, GOLD, 0, tall / 2, 0.006);
    flat(wide * 0.7, tall * 0.7, '#8a6426', 0, tall / 2, 0.009);
    flat(wide * 0.64, tall * 0.62, '#7cc4e0', 0, tall * 0.5, 0.012);
    flat(wide * 0.64, tall * 0.18, '#58a050', 0, tall * 0.28, 0.017);
    flat(wide * 0.6, tall * 0.13, '#d84a44', 0, tall * 0.74, 0.017);
    flat(wide * 0.1, tall * 0.26, '#2a58b0', wide * 0.1, tall * 0.42, 0.022);
    flat(wide * 0.07, tall * 0.2, '#f4efe4', -wide * 0.12, tall * 0.4, 0.022);
    const line = (raise: (i: number) => number) =>
        CREST.map((_, i) => place((i / (CREST.length - 1) - 0.5) * wide * 0.94, raise(i), 0.004));
    const foot = line(() => tall - 0.012);
    put(
        band(
            foot,
            line((i) => tall + (CREST[i] ?? 0)),
        ),
        GOLD,
        [0, 0, 0],
    );
    const swags = line((i) => -(CREST[i] ?? 0) * 0.35);
    put(
        band(
            swags,
            line(() => 0.014),
        ),
        GOLD,
        [0, 0, 0],
    );
}

function addCrown(put: Put): void {
    around(PANELS, (_, i) => addPanel(put, ((i + 0.5) / PANELS) * TURN));
    around(PANELS, (angle) => {
        const at = (y: number, out = 0.678): Point => {
            const far = out + ((y - CROWN.low) / 0.18) * 0.036;
            return [Math.sin(angle) * far, y, Math.cos(angle) * far];
        };
        addTimber(put, '#e2c886', at(0.08), at(0.3), 0.036, 0.02);
        put(new ConeGeometry(0.02, 0.06, 5), GOLD, at(0.325));
        addBulbs(put, between(at(0.115, 0.692), at(0.265, 0.692), 4), '#ffdca4', 0.011);
    });
}

const STRIPES = 24;
const TENT = [
    [0.675, 0.27],
    [0.37, 0.375],
    [0.14, 0.53],
] as const;

// Steep at its peak and spreading at its foot, in red and white.
function addTent(put: Put): void {
    for (let i = 0; i < STRIPES; i++) {
        const lines = TENT.map(([out, y]) => ringLine(out, y, STRIPES).slice(i, i + 2));
        lines.slice(1).forEach((upper, k) => {
            put(band(lines[k] ?? [], upper), i % 2 ? '#f6efe2' : RED, [0, 0, 0]);
        });
    }
    put(new CylinderGeometry(0.13, 0.175, 0.035, 16, 1, true), '#c87a3a', [0, 0.545, 0]);
    put(new CylinderGeometry(0.06, 0.13, 0.045, 16), '#d08444', [0, 0.584, 0]);
    // A line of music round the dome
    put(new CylinderGeometry(0.107, 0.114, 0.004, 16, 1, true), '#4a2a18', [0, 0.59, 0]);
    put(new CylinderGeometry(0.126, 0.131, 0.004, 16, 1, true), '#4a2a18', [0, 0.572, 0]);
    around(8, (angle, i) => {
        const at = [Math.sin(angle) * 0.12, 0.583 + (i % 2) * 0.008, Math.cos(angle) * 0.12];
        const [x = 0, y = 0, z = 0] = at;
        put(new BoxGeometry(0.014, 0.022, 0.012), '#2a1a14', [x, y, z], (note) => {
            note.rotation.y = angle;
        });
    });
    put(new SphereGeometry(0.066, 10, 3, 0, TURN, 0, Math.PI / 2), '#3a66b8', [0, 0.598, 0]);
}

function swingsTop(put: Put): void {
    addStorm(put);
    addCrown(put);
    addTent(put);
    addConductor(put, 0.645);
}

// A red shell for one in a chrome hoop, hung from four chains in black sleeves.
function swingChair(put: Put): void {
    put(new BoxGeometry(0.052, 0.01, 0.052), RED, [0, -CHAIN, 0]);
    put(new BoxGeometry(0.01, 0.05, 0.052), RED, [-0.026, -CHAIN + 0.028, 0]);
    addTimber(put, '#d4d8dc', [0.04, -CHAIN + 0.028, -0.03], [0.04, -CHAIN + 0.028, 0.03], 0.006);
    for (const side of [-0.03, 0.03]) {
        addTimber(
            put,
            '#d4d8dc',
            [-0.03, -CHAIN + 0.03, side],
            [0.04, -CHAIN + 0.028, side],
            0.006,
        );
        for (const front of [-0.024, 0.026]) {
            const knee = [front * 0.8, -CHAIN * 0.6, side * 0.8] as const;
            addTimber(put, '#26262a', [front, -CHAIN + 0.03, side], knee, 0.009);
            addTimber(put, '#c8ccd0', knee, [front * 0.4, 0, side * 0.5], 0.004);
        }
    }
}

function swingRider(put: Put): void {
    put(new BoxGeometry(0.026, 0.05, 0.036), '#ffffff', [-0.008, -CHAIN + 0.032, 0]);
    put(new BoxGeometry(0.044, 0.016, 0.034), '#3c4a6a', [0.014, -CHAIN + 0.014, 0]);
    put(new BoxGeometry(0.014, 0.04, 0.032), '#3c4a6a', [0.034, -CHAIN - 0.012, 0]);
    put(new IcosahedronGeometry(0.0155, 0), '#c99a78', [-0.004, -CHAIN + 0.072, 0]);
}

function chairAt(i: number): { readonly angle: number; readonly out: number } {
    let left = i;
    for (const [row, { count, out }] of ROWS.entries()) {
        if (left < count) return { angle: ((left + row * 0.5) / count) * TURN, out };
        left -= count;
    }
    return { angle: 0, out: 0 };
}
const SEATS = Array.from({ length: CHAIRS }, (_, i) => chairAt(i));

function poseChair(out: Matrix4, i: number, turned: number, power: number): Matrix4 {
    const { angle, out: far } = SEATS[i] ?? { angle: 0, out: 0 };
    spin(poseTop(out, turned, power), angle);
    return pitch(shift(out, 0, far * 0.09 - 0.01, far), -0.62 * power * power);
}

const SHIRTS = ['#c8403a', '#3f6fb0', '#e8e4d8', '#e0b040', '#4a8a5a', '#8a5a9a', '#e88a5a'];

export const sillySwings: Whirl = {
    ride: 'Silly Symphony Swings',
    at: [SWINGS.x, SWINGS.z],
    reach: 2,
    top: 2.6,
    cycle: { run: 80, rest: 26, ramp: 9 },
    into: 20,
    parts: [
        {
            name: 'swings canopy',
            count: 1,
            lit: true,
            draw: swingsTop,
            pose: (out, _, { turned, power }) => poseTop(out, turned, power),
        },
        {
            name: 'swings chairs',
            count: CHAIRS,
            draw: swingChair,
            pose: (out, i, { turned, power }) => poseChair(out, i, turned, power),
        },
        {
            name: 'swings riders',
            count: CHAIRS,
            draw: swingRider,
            colours: SEATS.map((_, i) => SHIRTS[(i * 5) % SHIRTS.length] ?? '#ffffff'),
            pose(out, i, { turned, power, seconds }) {
                poseChair(out, i, turned, power);
                if (seconds === 0) out.scale(NOBODY);
            },
        },
    ],
};

const TRUNK = { reach: 0.19, high: 1 } as const;

// The painted trunk that stays put: hills under a blue sky, and the tornado's funnel over them.
export function swingsTrunk(put: Put): void {
    const { reach, high } = TRUNK;
    const { deck } = SWINGS;
    const core = new CylinderGeometry(SWINGS.core, SWINGS.core, deck - 0.05, 16, 1, true);
    put(core, '#a9b8a0', [0, (deck - 0.05) / 2, 0]);
    put(new CylinderGeometry(0.25, 0.27, 0.05, 20), '#c79c84', [0, deck + 0.025, 0]);
    put(new CylinderGeometry(reach, reach, high - deck, 20, 1, true), '#62aee0', [
        0,
        (high + deck) / 2,
        0,
    ]);
    const on = (angle: number, y: number, out: number): Point => [
        Math.sin(angle) * (reach + out),
        y,
        Math.cos(angle) * (reach + out),
    ];
    const round = Array.from({ length: 31 }, (_, i) => (i / 30) * TURN);
    const hill = (y: (i: number) => number, out: number) => round.map((a, i) => on(a, y(i), out));
    const peaks = hill((i) => deck + 0.15 + 0.03 * Math.sin((i % 30) * 2.4), 0.008);
    put(
        band(
            hill(() => deck + 0.04, 0.008),
            peaks,
        ),
        '#5cc09a',
        [0, 0, 0],
    );
    const meadow = hill((i) => deck + 0.1 + 0.012 * Math.cos((i / 30) * TURN * 4), 0.013);
    put(
        band(
            hill(() => deck + 0.04, 0.013),
            meadow,
        ),
        '#58b464',
        [0, 0, 0],
    );
    for (const side of [0.6, 0.6 + Math.PI]) {
        const edge = (way: number) =>
            Array.from({ length: 6 }, (_, i) => {
                const up = i / 5;
                const half = 0.12 + 0.95 * up * up;
                return on(side + 0.5 * (1 - up) + way * half, deck + 0.14 + up * 0.43, 0.004);
            });
        put(band(edge(-1), edge(1)), '#2f6cb8', [0, 0, 0]);
        for (let k = 0; k < 5; k++) {
            const arc = (thick: number) =>
                Array.from({ length: 7 }, (_, i) => {
                    const way = i / 6 - 0.5;
                    const y = 0.92 - k * 0.062 - 0.09 * (0.25 - way * way) * 4 + thick;
                    return on(side + 0.1 * k + way * (1.7 - k * 0.24), y, 0.009);
                });
            put(band(arc(0), arc(0.008)), '#f2f8fc', [0, 0, 0]);
        }
    }
}
