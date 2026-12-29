import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    type Object3D,
} from 'three';

import { around, type Put } from './pieces';
import { addTimber } from './timber';
import { pitch, shift, spin, type Whirl } from './whirl';

export const CARROUSEL = [0.4, -47.5] as const;
export const DUMBO = [0.85, -50.7] as const;
export const TEA_CUPS = [6.7, -48.55] as const;

const TURN = Math.PI * 2;
const [WHITE, GOLD, BRASS, NAVY] = ['#f6f3ee', '#d9a93f', '#b98a4a', '#2c3a86'];
const [PLUM, SKY] = ['#7a62b0', '#66aad1'];

// A cylinder that lies along the way a thing travels.
const lying = (from: number, to: number, long: number, sides = 8) =>
    new CylinderGeometry(from, to, long, sides).rotateZ(Math.PI / 2);
const ball = (size: number, x = 1, y = 1, z = 1, sides = 9) =>
    new SphereGeometry(size, sides, Math.ceil(sides * 0.7)).scale(x, y, z);

const TENT_POSTS = 16;

// The tent stands still over King Arthur's turning horses.
export function carrousel(put: Put): void {
    put(new CylinderGeometry(1.1, 1.13, 0.05, 32), '#d8b8a4', [0, 0.025, 0]);
    for (let i = 0; i < 24; i++) {
        const slice = new CylinderGeometry(0.1, 1.13, 0.42, 1, 1, true, (i / 24) * TURN, TURN / 24);
        put(slice, i % 2 ? '#2f80cc' : '#3d92da', [0, 0.95, 0]);
    }
    // The cream crown painted round its peak, with petals along the edge
    put(new CylinderGeometry(0.1, 0.56, 0.19, 24, 1, true), '#f3ead2', [0, 1.075, 0]);
    around(8, (angle, i) => {
        const at = [Math.sin(angle) * 0.56, 0.977, Math.cos(angle) * 0.56] as const;
        put(new CylinderGeometry(0.17, 0.17, 0.012, 12), '#f3ead2', at, (petal) => {
            petal.rotation.set(0.39, angle, 0, 'YXZ');
        });
        const jewel = [Math.sin(angle) * 0.5, 1.02, Math.cos(angle) * 0.5] as const;
        put(ball(0.045, 1, 0.4), i % 2 ? PLUM : GOLD, jewel);
    });
    put(new CylinderGeometry(1.14, 1.14, 0.07, 32, 1, true), SKY, [0, 0.71, 0]);
    put(new CylinderGeometry(1.15, 1.15, 0.02, 32, 1, true), GOLD, [0, 0.755, 0]);
    // The valance hangs in scallops, edged in white
    around(48, (angle) => {
        const at = [Math.sin(angle) * 1.14, 0.665, Math.cos(angle) * 1.14] as const;
        put(new CylinderGeometry(0.05, 0.05, 0.008, 6).rotateX(Math.PI / 2), SKY, at, (flap) => {
            flap.rotation.y = angle;
        });
        put(new ConeGeometry(0.02, 0.05, 4), GOLD, [at[0], 0.79, at[2]]);
    });
    around(TENT_POSTS, (angle) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        addTimber(put, GOLD, [x * 1.1, 0.04, z * 1.1], [x * 1.06, 0.74, z * 1.06], 0.022);
    });
    put(new CylinderGeometry(0.1, 0.12, 0.1, 12), GOLD, [0, 1.18, 0]);
    put(new ConeGeometry(0.11, 0.2, 12), PLUM, [0, 1.33, 0]);
    put(ball(0.03), GOLD, [0, 1.45, 0]);
    addTimber(put, GOLD, [0, 1.45, 0], [0, 1.66, 0], 0.01);
    put(new BoxGeometry(0.14, 0.07, 0.006), '#c8372f', [0.07, 1.61, 0]);
}

// Under the tent: the deck, the mirrored drum and the gilded boards that turn with the horses.
function carrouselDeck(put: Put): void {
    put(new CylinderGeometry(1, 1, 0.04, 32), '#8a6a58', [0, 0.08, 0]);
    put(new CylinderGeometry(0.3, 0.3, 0.6, 16), '#a8322c', [0, 0.38, 0]);
    around(8, (angle) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        const facing = (piece: Object3D) => {
            piece.rotation.y = angle;
        };
        put(new BoxGeometry(0.15, 0.3, 0.02), '#bcd3de', [x * 0.3, 0.36, z * 0.3], facing);
        put(new BoxGeometry(0.19, 0.035, 0.03), GOLD, [x * 0.3, 0.54, z * 0.3], facing);
    });
    put(new CylinderGeometry(1, 0.96, 0.09, 24, 1, true), '#eee6d8', [0, 0.6, 0]);
    put(new CylinderGeometry(0.98, 0.95, 0.025, 24, 1, true), '#d0522e', [0, 0.55, 0]);
    around(12, (angle, i) => {
        const at = [Math.sin(angle), 0.605, Math.cos(angle)] as const;
        put(ball(0.055, 1, 1, 0.35, 7), i % 2 ? '#9cc0d8' : GOLD, at, (mirror) => {
            mirror.rotation.y = angle;
        });
    });
}

// The inner rows are shorter, so they hold fewer horses.
export const HORSE_ROWS = [
    { out: 0.9, count: 21 },
    { out: 0.77, count: 19 },
    { out: 0.64, count: 16 },
    { out: 0.51, count: 12 },
] as const;
const PLACES = HORSE_ROWS.flatMap(({ out, count }, row) =>
    Array.from({ length: count }, (_, i) => ({ out, angle: ((i + row * 0.5) / count) * TURN })),
);
const HORSES = PLACES.length;

// A jumper on its pole, facing the way that it goes.
function horse(put: Put): void {
    put(ball(0.04, 1.7, 0.85, 0.75, 7), WHITE, [0, 0, 0]);
    const leaning = (angle: number) => (piece: Object3D) => {
        piece.rotation.z = angle;
    };
    put(new CylinderGeometry(0.014, 0.026, 0.085, 6), WHITE, [0.068, 0.045, 0], leaning(-0.55));
    put(new BoxGeometry(0.05, 0.024, 0.02), WHITE, [0.105, 0.075, 0], leaning(-0.7));
    put(new BoxGeometry(0.012, 0.075, 0.016), '#d8d4cc', [0.052, 0.062, 0], leaning(-0.55));
    for (const side of [-0.016, 0.016]) {
        put(new BoxGeometry(0.06, 0.012, 0.01), WHITE, [0.075, -0.035, side], leaning(0.5));
        put(new BoxGeometry(0.065, 0.012, 0.01), WHITE, [-0.075, -0.035, side], leaning(0.6));
    }
    put(new BoxGeometry(0.05, 0.014, 0.018), '#d8d4cc', [-0.09, 0.012, 0], leaning(0.5));
    put(new CylinderGeometry(0.0045, 0.0045, 0.56, 4), GOLD, [0, 0.03, 0]);
}

function saddle(put: Put): void {
    put(new BoxGeometry(0.052, 0.026, 0.066), WHITE, [-0.005, 0.022, 0]);
    put(new BoxGeometry(0.02, 0.022, 0.06), WHITE, [0.05, 0.005, 0]);
}

const SADDLES = ['#c8372f', '#3f6fc0', '#8a4fa8', '#3f9a7a', '#e0a13c'] as const;
const coloursFor = (count: number, colours: readonly string[]) =>
    Array.from({ length: count }, (_, i) => colours[i % colours.length] ?? WHITE);

const CARROUSEL_SPEED = TURN / 18;
const poseHorse: Whirl['parts'][number]['pose'] = (out, i, { turned }) => {
    const { out: away, angle } = PLACES[i] ?? { out: 0.9, angle: 0 };
    spin(out, angle + turned * CARROUSEL_SPEED);
    // Neighbours rise and fall by turns
    const bob = 0.035 * Math.sin(turned * 2.1 + i * 1.9);
    shift(out, 0, 0.27 + bob, away);
};

const carrouselWhirl: Whirl = {
    ride: 'King Arthur Carrousel',
    at: CARROUSEL,
    reach: 1.1,
    top: 0,
    cycle: { run: 95, rest: 25, ramp: 6 },
    into: 12,
    parts: [
        {
            name: 'carrousel deck',
            count: 1,
            draw: carrouselDeck,
            pose: (out, _, { turned }) => spin(out, turned * CARROUSEL_SPEED),
        },
        { name: 'carrousel horses', count: HORSES, draw: horse, pose: poseHorse },
        {
            name: 'carrousel saddles',
            count: HORSES,
            draw: saddle,
            colours: coloursFor(HORSES, SADDLES),
            pose: poseHorse,
        },
    ],
};

// Dumbo's fountain and the blue and brass machine in the middle of it.
export function addDumbo(put: Put): void {
    put(new CylinderGeometry(0.96, 0.98, 0.07, 28), '#b8a890', [0, 0.035, 0]);
    put(new CylinderGeometry(0.9, 0.9, 0.012, 28), '#3f8fb0', [0, 0.074, 0]);
    put(new CylinderGeometry(0.46, 0.5, 0.1, 20), NAVY, [0, 0.11, 0]);
    put(new CylinderGeometry(0.4, 0.42, 0.09, 20), '#c22f5a', [0, 0.2, 0]);
    around(20, (angle) => {
        const at = [Math.sin(angle) * 0.415, 0.2, Math.cos(angle) * 0.415] as const;
        put(new ConeGeometry(0.035, 0.08, 3), '#8fc4e4', at, (point) => {
            point.rotation.y = angle;
        });
    });
    // Jets that play in the water between the elephants
    around(16, (angle) => {
        const at = [Math.sin(angle) * 0.66, 0.12, Math.cos(angle) * 0.66] as const;
        put(new ConeGeometry(0.018, 0.1, 5), '#dff1f8', at);
    });
    // Striped banners on tall posts mark the way in
    for (const [x, z] of [
        [-1.08, 0.35],
        [-1.08, -0.35],
        [1.08, 0.35],
        [1.08, -0.35],
    ] as const) {
        put(new CylinderGeometry(0.016, 0.022, 0.72, 6), NAVY, [x, 0.36, z]);
        put(ball(0.045), '#f8f4e8', [x, 0.75, z]);
        for (const [i, colour] of ['#b8305a', WHITE, '#6a4a9c', WHITE].entries())
            put(new BoxGeometry(0.008, 0.36, 0.035), colour, [x, 0.48, z + 0.04 + i * 0.035]);
    }
}

const ELEPHANTS = 16;
const HUB = 0.42;
const ARM = 0.82;

function dumboHub(put: Put): void {
    put(new CylinderGeometry(0.2, 0.32, 0.26, 12), NAVY, [0, 0.36, 0]);
    put(new CylinderGeometry(0.24, 0.2, 0.05, 12), BRASS, [0, 0.51, 0]);
    around(8, (angle) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        const hoop = new TorusGeometry(0.075, 0.012, 4, 12);
        put(hoop, BRASS, [x * 0.2, 0.6, z * 0.2], (ring) => {
            ring.rotation.y = angle + Math.PI / 2;
        });
        addTimber(put, BRASS, [x * 0.17, 0.54, z * 0.17], [x * 0.07, 0.86, z * 0.07], 0.018);
    });
    put(new CylinderGeometry(0.035, 0.07, 0.42, 8), '#e8c25a', [0, 0.72, 0]);
    // Timothy's balloon, in the colours of the rainbow
    put(new CylinderGeometry(0.045, 0.035, 0.05, 8), '#a8713a', [0, 0.95, 0]);
    const bands = ['#8a4fa8', '#2f7fc0', '#3fa06a', '#e8c230', '#e07a2e', '#c8372f'];
    bands.forEach((colour, i) => {
        const [from, wide] = [Math.PI - ((i + 1) / 6) * Math.PI, Math.PI / 6];
        put(new SphereGeometry(0.16, 14, 2, 0, TURN, from, wide), colour, [0, 1.17, 0]);
    });
    put(ball(0.035, 1, 1.2), '#7a5a48', [0, 1.36, 0]);
    put(new CylinderGeometry(0.012, 0.03, 0.05, 7), '#c8372f', [0, 1.42, 0]);
}

function dumboArm(put: Put): void {
    addTimber(put, BRASS, [0, 0, 0.1], [0, 0, ARM - 0.05], 0.022);
    addTimber(put, '#8a6a3a', [0, -0.06, 0.12], [0, -0.012, ARM * 0.7], 0.014);
}

// An elephant with his ears out, facing the way that he flies.
function elephant(put: Put): void {
    const [grey, dark] = ['#7d8598', '#5c6478'];
    put(ball(0.07, 1.4, 0.95, 0.9), grey, [-0.02, 0.02, 0]);
    put(ball(0.052, 1.05, 1, 1), grey, [0.1, 0.055, 0]);
    put(lying(0.013, 0.022, 0.07, 6), grey, [0.165, 0.04, 0], (trunk) => {
        trunk.rotation.z = 0.35;
    });
    for (const side of [-1, 1]) {
        put(ball(0.055, 0.75, 0.16, 1.15, 8), dark, [0.075, 0.085, side * 0.085], (ear) => {
            ear.rotation.x = side * -0.4;
        });
        put(ball(0.022, 1.7, 0.8, 0.8, 6), grey, [0.075, -0.035, side * 0.035]);
        put(ball(0.022, 1.7, 0.8, 0.8, 6), grey, [-0.115, -0.025, side * 0.035]);
        put(ball(0.009, 1, 1.3, 0.6, 5), '#f4f4f0', [0.145, 0.072, side * 0.022]);
    }
    put(lying(0.004, 0.007, 0.05, 4), dark, [-0.135, 0.04, 0]);
}

function elephantDress(put: Put): void {
    const rug = new SphereGeometry(0.075, 9, 3, 0, TURN, 0, Math.PI * 0.42).scale(1, 0.98, 0.95);
    put(rug, WHITE, [-0.03, 0.025, 0]);
    put(new CylinderGeometry(0.006, 0.026, 0.04, 7), WHITE, [0.1, 0.118, 0]);
    put(new CylinderGeometry(0.03, 0.03, 0.006, 8), WHITE, [0.1, 0.1, 0]);
}

const FLIGHT = TURN / 11;
const DRESS = ['#2fa8b8', '#e08a34', '#4f9a4a', '#c8405a', '#8a5ab0', '#e0bc3a'];
// Each rider works the lever in their own time, and all come down as the ride slows.
const lifted = (i: number, power: number, seconds: number) =>
    -0.1 + power * (0.28 + 0.24 * Math.sin(seconds * (0.21 + (i % 5) * 0.03) + i * 2.4));

const poseElephant: Whirl['parts'][number]['pose'] = (out, i, { turned, power, seconds }) => {
    const angle = lifted(i, power, seconds);
    shift(spin(out, (i / ELEPHANTS) * TURN + turned * FLIGHT), 0, HUB, 0);
    pitch(shift(pitch(out, -angle), 0, 0, ARM), angle);
};

const dumboWhirl: Whirl = {
    ride: 'Dumbo the Flying Elephant',
    at: DUMBO,
    reach: 1.1,
    top: 1.5,
    cycle: { run: 80, rest: 24, ramp: 7 },
    into: 25,
    parts: [
        {
            name: 'Dumbo’s hub',
            count: 1,
            draw: dumboHub,
            pose: (out, _, { turned }) => spin(out, turned * FLIGHT),
        },
        {
            name: 'Dumbo’s arms',
            count: ELEPHANTS,
            draw: dumboArm,
            pose(out, i, { turned, power, seconds }) {
                shift(spin(out, (i / ELEPHANTS) * TURN + turned * FLIGHT), 0, HUB, 0);
                pitch(out, -lifted(i, power, seconds));
            },
        },
        { name: 'elephants', count: ELEPHANTS, draw: elephant, pose: poseElephant },
        {
            name: 'elephants’ hats and rugs',
            count: ELEPHANTS,
            draw: elephantDress,
            colours: coloursFor(ELEPHANTS, DRESS),
            pose: poseElephant,
        },
    ],
};

const LANTERNS = ['#e8842c', '#2f7fb8', '#8a3f6a', '#3fa89a', '#e8c23a', '#5a4fa8'];
const LANTERN_POSTS = 7;
const lanternPost = (i: number) => {
    const angle = (i / LANTERN_POSTS) * TURN + 0.2;
    return [Math.sin(angle) * 1.2, Math.cos(angle) * 1.2] as const;
};

function addLantern(put: Put, colour: string, x: number, y: number, z: number): void {
    put(new CylinderGeometry(0.045, 0.02, 0.035, 6), colour, [x, y - 0.02, z]);
    put(new CylinderGeometry(0.018, 0.045, 0.03, 6), colour, [x, y + 0.012, z]);
    put(new CylinderGeometry(0.006, 0.006, 0.035, 4), GOLD, [x, y + 0.04, z]);
}

// The low wall round the tea party, with paper lanterns strung over it.
export function addTeaParty(put: Put): void {
    put(new CylinderGeometry(1.1, 1.12, 0.03, 32), '#c4b4a0', [0, 0.015, 0]);
    for (let i = 0; i < LANTERN_POSTS; i++) {
        const [[x0, z0], [x1, z1]] = [lanternPost(i), lanternPost(i + 1)];
        put(new CylinderGeometry(0.016, 0.022, 0.86, 6), '#4a7a5a', [x0, 0.43, z0]);
        put(ball(0.03, 1, 1, 1, 6), GOLD, [x0, 0.88, z0]);
        const sag = (share: number) => 0.84 - share * (1 - share) * 0.5;
        const line = [0, 0.25, 0.5, 0.75, 1].map((share) => {
            const [x, z] = [x0 + (x1 - x0) * share, z0 + (z1 - z0) * share];
            return [x, sag(share), z] as const;
        });
        line.slice(1).forEach((to, j) => addTimber(put, '#3a3a34', line[j] ?? to, to, 0.006));
        line.slice(1, 4).forEach(([x, y, z], j) => {
            const colour = LANTERNS[(i * 2 + j) % LANTERNS.length] ?? GOLD;
            addLantern(put, colour, x, y - 0.06, z);
        });
    }
}

const [TABLES, CUPS_EACH] = [3, 6];
const CUPS = TABLES * CUPS_EACH;
const [TABLE_OUT, CUP_OUT] = [0.565, 0.31];
const [FLOOR_SPEED, TABLE_SPEED] = [TURN / 16, TURN / 9];

// A floor painted in swirls, which turns with everything on it.
function teaFloor(put: Put): void {
    const swirl = ['#b0305e', '#7e4a9c', '#c84a7e', '#6a3f94'];
    for (let ring = 0; ring < 4; ring++) {
        const [inner, outer] = [ring * 0.262, (ring + 1) * 0.262];
        for (let i = 0; i < 12; i++) {
            const from = ((i + ring * 0.45) / 12) * TURN;
            const slice = new CylinderGeometry(inner, outer, 0.0001, 2, 1, true, from, TURN / 12);
            put(slice, swirl[i % 4] ?? '#b0305e', [0, 0.036, 0]);
        }
    }
}

function teaTable(put: Put): void {
    put(new CylinderGeometry(0.45, 0.46, 0.012, 24), '#8a5ab0', [0, 0.043, 0]);
    put(new CylinderGeometry(0.4, 0.4, 0.012, 24), '#c86a9c', [0, 0.046, 0]);
    put(new CylinderGeometry(0.16, 0.16, 0.012, 16), '#e8c25a', [0, 0.049, 0]);
}

// An open cup on its saucer, with a handle and the wheel that spins it.
function teaCup(put: Put): void {
    put(new CylinderGeometry(0.13, 0.08, 0.016, 14), WHITE, [0, 0.014, 0]);
    put(new CylinderGeometry(0.1, 0.066, 0.085, 14, 1, true), WHITE, [0, 0.066, 0]);
    put(new CylinderGeometry(0.102, 0.097, 0.014, 14, 1, true), '#c4bcc8', [0, 0.092, 0]);
    put(new CylinderGeometry(0.066, 0.066, 0.004, 12), '#9a90a0', [0, 0.032, 0]);
    put(new CylinderGeometry(0.006, 0.006, 0.05, 4), '#8a8a90', [0, 0.056, 0]);
    put(new CylinderGeometry(0.024, 0.024, 0.006, 9), '#fbfbfb', [0, 0.083, 0]);
    put(new TorusGeometry(0.026, 0.008, 4, 8, Math.PI), WHITE, [0.09, 0.066, 0], (handle) => {
        handle.rotation.z = -Math.PI / 2;
    });
}

const CHINA = [
    ['#f2a04a', '#f4b8cc', '#b8a4e0', '#8fd0c0', '#f2d85a', '#8fb8e8'],
    ['#e87a8a', '#a8d88a', '#f4e8d0', '#c08ad0', '#6fc0d8', '#f0b070'],
].flat();

const teaWhirl: Whirl = {
    ride: 'Mad Tea Party',
    at: TEA_CUPS,
    reach: 1.15,
    top: 0.95,
    cycle: { run: 85, rest: 22, ramp: 7 },
    into: 40,
    parts: [
        {
            name: 'tea party floor',
            count: 1,
            draw: teaFloor,
            pose: (out, _, { turned }) => spin(out, turned * FLOOR_SPEED),
        },
        {
            name: 'tea tables',
            count: TABLES,
            draw: teaTable,
            pose(out, i, { turned }) {
                spin(out, (i / TABLES) * TURN + turned * FLOOR_SPEED);
                spin(shift(out, 0, 0, TABLE_OUT), -turned * TABLE_SPEED);
            },
        },
        {
            name: 'tea cups',
            count: CUPS,
            draw: teaCup,
            colours: coloursFor(CUPS, CHINA),
            pose(out, i, { turned }) {
                const table = Math.floor(i / CUPS_EACH);
                spin(out, (table / TABLES) * TURN + turned * FLOOR_SPEED);
                const seat = ((i % CUPS_EACH) / CUPS_EACH) * TURN;
                spin(shift(out, 0, 0, TABLE_OUT), seat - turned * TABLE_SPEED);
                // Some riders turn their wheel harder than others, and not all the same way
                const keen = (i % 2 ? 1 : -1) * (0.7 + (i % 5) * 0.45);
                spin(shift(out, 0, 0.05, CUP_OUT), i + turned * keen);
            },
        },
    ],
};

export const FANTASYLAND_WHIRLS: readonly Whirl[] = [carrouselWhirl, dumboWhirl, teaWhirl];
