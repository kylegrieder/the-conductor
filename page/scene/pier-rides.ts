import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, type Object3D } from 'three';

import { goldenZephyr } from './golden-zephyr';
import { jumpinJellyfish } from './jumpin-jellyfish';
import { CAROUSEL, WHIRLWIND } from './pier-midway';
import { around, type Put } from './pieces';
import { sillySwings } from './silly-swings';
import { addTimber } from './timber';
import { pitch, shift, spin, type Whirl } from './whirl';

const TURN = Math.PI * 2;
const [GOLD, WHITE] = ['#d9a83c', '#f6f3ee'];
const every = (count: number, colours: readonly string[]) =>
    Array.from({ length: count }, (_, i) => colours[i % colours.length] ?? WHITE);

const BALLS = 8;
const [MAST, WHIRL_ARM] = [0.5, 0.52];
const WHIRL_SPEED = TURN / 8;

function whirlwindMast(put: Put): void {
    put(new CylinderGeometry(0.1, 0.16, 0.66, 12), '#6a4a9c', [0, 0.4, 0]);
    put(new CylinderGeometry(0.17, 0.12, 0.08, 12), '#4f9ac8', [0, 0.72, 0]);
    put(new SphereGeometry(0.12, 12, 8), '#e8c84a', [0, 0.82, 0]);
    around(5, (angle, i) => {
        const colour = ['#f2cf3a', '#4f8fd0', '#c8403a', '#8a5ab0', '#5fa850'][i] ?? GOLD;
        const at = [Math.sin(angle) * 0.13, 0.62, Math.cos(angle) * 0.13] as const;
        put(new SphereGeometry(0.045, 8, 6), colour, at);
    });
}

// A bent purple arm with its cap, in the way that a claw holds a marble.
function whirlwindArm(put: Put): void {
    addTimber(put, '#7a58ac', [0, 0, 0.08], [0, 0.17, WHIRL_ARM * 0.62], 0.055);
    addTimber(put, '#7a58ac', [0, 0.17, WHIRL_ARM * 0.6], [0, 0.17, WHIRL_ARM], 0.05);
    const cap = new SphereGeometry(0.1, 10, 4, 0, TURN, 0, Math.PI / 2);
    put(cap, '#6a4a9c', [0, 0.1, WHIRL_ARM]);
    put(new TorusGeometry(0.095, 0.018, 5, 12).rotateX(Math.PI / 2), '#8a6abc', [
        0,
        0.1,
        WHIRL_ARM,
    ]);
}

function memoryBall(put: Put): void {
    put(new SphereGeometry(0.115, 12, 9), WHITE, [0, 0, WHIRL_ARM]);
    // The open half that the riders sit in
    put(new SphereGeometry(0.119, 8, 3, 0.4, 2.3, 0.9, 0.75), '#4a3a5a', [0, 0, WHIRL_ARM]);
}

const poseBall: Whirl['parts'][number]['pose'] = (out, i, { turned, power, seconds }) => {
    const lift = -0.3 + power * (0.42 + 0.16 * Math.sin(seconds * 0.5 + (i / BALLS) * TURN));
    spin(out, (i / BALLS) * TURN + turned * WHIRL_SPEED);
    pitch(shift(out, 0, MAST, 0), -lift);
};

const whirlwind: Whirl = {
    ride: 'Inside Out',
    at: [WHIRLWIND.x, WHIRLWIND.z],
    reach: 1,
    top: 1.4,
    cycle: { run: 80, rest: 22, ramp: 7 },
    into: 45,
    parts: [
        {
            name: 'whirlwind mast',
            count: 1,
            draw: whirlwindMast,
            pose: (out, _, { turned }) => spin(out, turned * WHIRL_SPEED),
        },
        { name: 'whirlwind arms', count: BALLS, draw: whirlwindArm, pose: poseBall },
        {
            name: 'memory balls',
            count: BALLS,
            draw: memoryBall,
            colours: [
                '#f2cf3a',
                '#4f8fd0',
                '#c8403a',
                '#e88ab8',
                '#8fc8e8',
                '#b8406a',
                '#f0b040',
                '#8a5ab0',
            ],
            pose: poseBall,
        },
    ],
};

const CRITTER_ROWS = [0.62, 0.46, 0.3] as const;
const CRITTERS = 30;
const CRITTER_SPEED = TURN / 17;

function critterDeck(put: Put): void {
    put(
        new CylinderGeometry(CAROUSEL.radius * 0.93, CAROUSEL.radius * 0.93, 0.02, 24),
        '#b8864e',
        [0, 0.08, 0],
    );
    put(new CylinderGeometry(0.17, 0.17, 0.52, 10), '#c8372f', [0, 0.35, 0]);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.17, 0.36, Math.cos(angle) * 0.17] as const;
        put(new BoxGeometry(0.09, 0.26, 0.012), '#cfe0e6', at, (glass: Object3D) => {
            glass.rotation.y = angle;
        });
    });
}

// An armadillo, a rabbit or a ram, all alike from here but for their coats.
function critter(put: Put): void {
    put(new SphereGeometry(0.045, 8, 6).scale(1.45, 0.95, 0.85), WHITE, [0, 0, 0]);
    put(new SphereGeometry(0.03, 7, 5).scale(1.2, 1, 0.9), WHITE, [0.07, 0.035, 0]);
    for (const side of [-0.013, 0.013])
        put(new BoxGeometry(0.01, 0.045, 0.012), '#d8c8b8', [0.055, 0.075, side]);
    put(new BoxGeometry(0.035, 0.05, 0.05), '#b0a090', [0.03, -0.045, 0]);
    put(new BoxGeometry(0.035, 0.05, 0.05), '#b0a090', [-0.035, -0.045, 0]);
    put(new CylinderGeometry(0.005, 0.005, 0.5, 4), '#d8c8b8', [0, 0.1, 0]);
}

const critters: Whirl = {
    ride: "Jessie's Critter Carousel",
    at: [CAROUSEL.x, CAROUSEL.z],
    reach: 1,
    top: 0,
    cycle: { run: 90, rest: 24, ramp: 6 },
    into: 55,
    parts: [
        {
            name: 'critter carousel deck',
            count: 1,
            draw: critterDeck,
            pose: (out, _, { turned }) => spin(out, turned * CRITTER_SPEED),
        },
        {
            name: 'critters',
            count: CRITTERS,
            draw: critter,
            colours: every(CRITTERS, ['#b87a4a', '#e8d8b8', '#8a8a90', '#d89a5a', '#6a4a34']),
            pose(out, i, { turned }) {
                const row = i % CRITTER_ROWS.length;
                const place = Math.floor(i / CRITTER_ROWS.length) + row * 0.5;
                const angle = (place / (CRITTERS / CRITTER_ROWS.length)) * TURN;
                spin(out, angle + turned * CRITTER_SPEED);
                const bob = row === 2 ? 0 : 0.03 * Math.sin(turned * 2 + i * 1.7);
                shift(out, 0, 0.2 + bob, CRITTER_ROWS[row] ?? 0.62);
            },
        },
    ],
};

export const PIER_WHIRLS: readonly Whirl[] = [
    goldenZephyr,
    sillySwings,
    whirlwind,
    critters,
    ...jumpinJellyfish,
];
