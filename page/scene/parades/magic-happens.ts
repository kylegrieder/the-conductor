import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    OctahedronGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import type { Decor } from '../decor/kit';
import { person } from '../parade-figures';
import { around, type Put } from '../pieces';
import type { Point } from '../timber';
import { base, type Unit } from './kit';
import {
    blooms,
    cinderellaCoach,
    encantoCandle,
    frozenIceMountain,
    plate,
    princessAndTheFrog,
    profile,
    rope,
    shaded,
    sleepingBeautyTurrets,
    swordInTheStone,
} from './magic-happens-finale';

const [WHITE, BLACK, SKIN, TAN] = ['#f6f3ee', '#1a1a1c', '#e0ac86', '#b5784a'];
const [WOOD, DARK_WOOD, MARIGOLD, CREAM] = ['#8a4e2a', '#5e321c', '#f29a12', '#e9dfc3'];
const PEARL = ['#4a6ac8', '#7c8fd0', '#8fd0d8', '#b7a5d8', '#e0a8c8', '#8f7cc8'];

function entourageDancer(put: Put): void {
    const coat = '#5a4ac0';
    person(put, [0, 0, 0], { coat, legs: '#2f55b0', hat: { colour: '#7c8fd0', tall: 0.07 } });
    put(new OctahedronGeometry(0.016), '#f0d878', [0, 0.305, 0]);
    put(new ConeGeometry(0.062, 0.13, 7, 1, true), '#8fd0d8', [0, 0.105, -0.022]);
    for (const side of [-1, 1])
        put(new OctahedronGeometry(0.022), '#e0a8e0', [side * 0.047, 0.16, 0]);
}

// A dancer of the ocean, trailing turquoise silk from both arms.
function ribbonDancer(put: Put): void {
    person(put, [0, 0, 0], { coat: '#2ab0b8', gown: '#5fd0d0', hair: BLACK, skin: TAN });
    put(new OctahedronGeometry(0.028).scale(1.3, 0.8, 1), '#7ae0d8', [0, 0.232, 0]);
    for (const side of [-1, 1]) {
        const silk = [
            [-0.01, 0.17],
            [-0.11, 0.13],
            [-0.14, 0.04],
            [-0.08, 0.07],
            [-0.02, 0.12],
        ] as const;
        profile(put, '#38c4d8', silk, 0.008, side * 0.062);
    }
}

function marigoldDancer(put: Put): void {
    person(put, [0, 0, 0], { coat: '#c43b7c', gown: MARIGOLD, hair: BLACK, skin: TAN });
    put(new ConeGeometry(0.08, 0.1, 9, 1, true), MARIGOLD, [0, 0.055, 0]);
    put(new TorusGeometry(0.076, 0.006, 3, 9), '#c43b7c', [0, 0.014, 0], (band) => {
        band.rotation.x = Math.PI / 2;
    });
    for (const x of [-0.024, 0, 0.024])
        put(new OctahedronGeometry(0.017), x ? MARIGOLD : '#ffd23a', [x, 0.225, 0.004]);
}

function genie(put: Put): void {
    const blue = '#2f8ad8';
    put(new ConeGeometry(0.03, 0.11, 7).rotateX(Math.PI), blue, [0, 0.065, 0]);
    put(new CylinderGeometry(0.052, 0.022, 0.085, 7), blue, [0, 0.155, 0]);
    put(new CylinderGeometry(0.027, 0.03, 0.018, 7), '#c8323a', [0, 0.115, 0]);
    for (const side of [-1, 1])
        put(
            new CylinderGeometry(0.012, 0.012, 0.075, 5),
            blue,
            [side * 0.043, 0.165, 0.01],
            (a) => {
                a.rotation.z = side * 1.1;
            },
        );
    put(new IcosahedronGeometry(0.033, 1), blue, [0, 0.228, 0]);
    put(new ConeGeometry(0.01, 0.05, 5), BLACK, [0, 0.278, -0.008]);
    put(new ConeGeometry(0.012, 0.035, 5), BLACK, [0, 0.195, 0.034], (beard) => {
        beard.rotation.x = Math.PI;
    });
}

function tinkerBell(put: Put): void {
    person(put, [0, 0, 0], { coat: '#3fa54a', gown: '#3fa54a', hair: '#e8c860' });
    for (const side of [-1, 1]) {
        const wing = [
            [0, 0],
            [side * 0.048, 0.09],
            [side * 0.07, 0.055],
            [side * 0.045, 0],
            [side * 0.048, -0.045],
        ] as const;
        plate(put, '#d8f2f8', wing, 0.006, [side * 0.012, 0.15, -0.035]);
    }
}

function pinocchio(put: Put): void {
    person(put, [0, 0, 0], { coat: '#c62f35', legs: SKIN, hair: BLACK, size: 0.92 });
    put(new BoxGeometry(0.052, 0.03, 0.04), '#f2c232', [0, 0.085, 0]);
    put(new BoxGeometry(0.035, 0.014, 0.012), '#2f6fc4', [0, 0.148, 0.027]);
    put(new CylinderGeometry(0.02, 0.028, 0.028, 8), '#f2c232', [0, 0.215, -0.004]);
    put(new OctahedronGeometry(0.016).scale(0.3, 2, 0.6), '#d83a3a', [0.022, 0.245, -0.008]);
}

function fairyGodmother(put: Put): void {
    const cloak = '#8ab8e8';
    person(put, [0, 0, 0], { coat: cloak, gown: cloak, hair: '#dfe0e6' });
    put(new ConeGeometry(0.04, 0.07, 7), cloak, [0, 0.235, -0.012]);
    put(new BoxGeometry(0.035, 0.016, 0.012), '#e86a8a', [0, 0.158, 0.028]);
    rope(
        put,
        CREAM,
        [
            [0.055, 0.11, 0.035],
            [0.075, 0.2, 0.05],
        ],
        0.007,
    );
    put(new OctahedronGeometry(0.014), '#fff2a0', [0.075, 0.21, 0.052]);
}

function mickeySorcerer(put: Put, [x, y, z]: Point): void {
    const robe = '#2e7fd0';
    for (const side of [-1, 1])
        put(new SphereGeometry(0.022, 7, 5), '#e8b830', [x + side * 0.025, y + 0.012, z + 0.012]);
    put(new ConeGeometry(0.075, 0.17, 10), robe, [x, y + 0.105, z]);
    put(new CylinderGeometry(0.03, 0.045, 0.08, 8), '#6b3fa0', [x, y + 0.155, z]);
    for (const side of [-1, 1]) {
        put(
            new CylinderGeometry(0.014, 0.024, 0.09, 6),
            robe,
            [x + side * 0.064, y + 0.18, z],
            (a) => {
                a.rotation.z = side * 1.15;
            },
        );
        put(new IcosahedronGeometry(0.017, 0), WHITE, [x + side * 0.105, y + 0.2, z]);
        put(
            new CylinderGeometry(0.036, 0.036, 0.012, 10),
            BLACK,
            [x + side * 0.05, y + 0.3, z],
            (e) => {
                e.rotation.x = Math.PI / 2;
            },
        );
    }
    put(new IcosahedronGeometry(0.046, 1), BLACK, [x, y + 0.24, z]);
    put(new IcosahedronGeometry(0.031, 1).scale(1, 1, 0.55), SKIN, [x, y + 0.233, z + 0.034]);
    put(new OctahedronGeometry(0.01), BLACK, [x, y + 0.232, z + 0.056]);
    put(new ConeGeometry(0.04, 0.12, 9), '#3a5ad0', [x, y + 0.335, z - 0.004]);
}

// Gold wire that loops out from the plinth and ends in little stars.
function goldSwirls(put: Put): void {
    for (const side of [-1, 1])
        [0.3, 0.1, -0.13, -0.3].forEach((z, n) => {
            const line: Point[] = [];
            const high = 0.1 + (n % 2) * 0.06;
            for (let i = 0; i <= 10; i++) {
                const turn = (i / 10) * Math.PI * 2.4;
                const out = 0.085 * (1 - i / 14);
                line.push([
                    side * (0.135 + Math.sin(i / 3.4) * 0.04),
                    0.13 + high - Math.cos(turn) * out,
                    z + Math.sin(turn) * out,
                ]);
            }
            rope(put, '#d8ac48', line, 0.013);
            put(new OctahedronGeometry(0.022), '#f4dc8a', [side * 0.16, 0.17 + high * 1.7, z]);
        });
}

function hatTrimmings(put: Put, bulb: Decor['bulb']): void {
    const z = -0.1;
    for (const turn of [0.5, 2.6, 4.7]) {
        const wire: Point[] = [];
        for (let i = 0; i <= 14; i++) {
            const up = i / 14;
            const angle = turn + up * 3.4;
            const out = 0.162 * (1 - up) + 0.008;
            wire.push([Math.sin(angle) * out, 0.2 + up * 0.71, z + Math.cos(angle) * out]);
        }
        rope(put, '#d8ac48', wire, 0.011);
    }
    const moon = [
        [0.02, 0.09],
        [-0.04, 0.06],
        [-0.06, 0],
        [-0.04, -0.06],
        [0.03, -0.08],
        [-0.01, -0.03],
        [-0.015, 0.03],
    ] as const;
    plate(put, '#2f55b0', moon, 0.03, [-0.01, 0.4, z + 0.125]);
    for (const [x, y, depth] of [
        [0.075, 0.53, 0.075],
        [-0.075, 0.62, 0.05],
        [0.13, 0.35, 0.06],
        [-0.13, 0.27, -0.05],
        [0.03, 0.73, 0.045],
    ] as const) {
        const at: Point = [x, y, z + depth];
        put(new OctahedronGeometry(0.028).scale(1, 1.35, 0.4), '#f4dc8a', at);
        bulb(at, '#fff0c0', 1.5);
    }
}

// The sorcerer's hat, pearly and wound with gold, behind Mickey on a swirled plinth.
function mickeyHat({ put, bulb }: Decor): void {
    base(put, 0.76, 0.33, 0.06, '#8f7cc8');
    const swirl = ['#8fd0d8', '#e0a8c8', '#c9a45c'];
    swirl.forEach((colour, i) => {
        const disc = new CylinderGeometry(0.15 - i * 0.012, 0.165 - i * 0.012, 0.038, 14);
        put(disc.scale(1, 1, 1.9 - i * 0.2), colour, [0, 0.1 + i * 0.036, -0.02]);
    });
    const hat = new ConeGeometry(0.162, 0.72, 16, 6, true);
    put(shaded(hat, PEARL), 'painted', [0, 0.55, -0.1]);
    put(new TorusGeometry(0.157, 0.016, 5, 18), '#c9a45c', [0, 0.2, -0.1], (brim) => {
        brim.rotation.x = Math.PI / 2;
    });
    put(new OctahedronGeometry(0.035), '#f4dc8a', [0, 0.915, -0.1]);
    hatTrimmings(put, bulb);
    goldSwirls(put);
    put(new CylinderGeometry(0.075, 0.09, 0.09, 12), '#8fd0d8', [0, 0.17, 0.23]);
    put(new CylinderGeometry(0.085, 0.075, 0.025, 12), '#e0a8c8', [0, 0.22, 0.23]);
    mickeySorcerer(put, [0, 0.23, 0.23]);
    person(put, [0, 0.08, -0.33], { coat: '#e86a8a', gown: '#8f7cc8', ears: BLACK, hair: BLACK });
}

function carvedWaves(put: Put): void {
    for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
            const z = 0.3 - i * 0.19;
            const size = 0.085 - (i % 2) * 0.015;
            const curl: Point[] = [];
            for (let j = 0; j <= 11; j++) {
                const turn = (j / 11) * Math.PI * 2.5;
                const out = size * (1 - j / 16);
                curl.push([
                    side * (0.158 - j * 0.001),
                    0.125 + Math.cos(turn) * out,
                    z + Math.sin(turn) * out,
                ]);
            }
            rope(put, i % 2 ? '#b06a36' : '#a05a2e', curl, 0.028);
        }
    }
    for (const x of [-0.1, 0, 0.1])
        put(new IcosahedronGeometry(0.07, 0).scale(0.85, 1.25, 1), x ? WOOD : '#a05a2e', [
            x,
            0.11,
            0.39 - Math.abs(x) * 0.4,
        ]);
}

// The tall oval of sea behind the canoe, in a carved frame with horns.
function oceanScreen(put: Put): void {
    const z = -0.34;
    const disc = new CylinderGeometry(0.13, 0.13, 0.025, 20).rotateX(Math.PI / 2);
    put(shaded(disc.scale(1, 2.2, 1), ['#c9a86a', '#9fc4bc', '#5f9a9a']), 'painted', [0, 0.52, z]);
    const frame = new TorusGeometry(0.145, 0.026, 6, 24).scale(1, 2.05, 1.2);
    put(frame, WOOD, [0, 0.52, z]);
    for (const side of [-1, 1]) {
        const horn = [
            [0, 0.79],
            [side * 0.05, 0.87],
            [side * 0.18, 0.93],
            [side * 0.09, 0.82],
            [side * 0.04, 0.77],
        ] as const;
        plate(put, DARK_WOOD, horn, 0.035, [0, 0, z]);
        const wave = [
            [side * 0.1, 0.06],
            [side * 0.185, 0.06],
            [side * 0.18, 0.4],
            [side * 0.13, 0.3],
        ] as const;
        plate(put, '#2a8a9a', wave, 0.03, [0, 0, z + 0.03]);
    }
}

function canoeAndSail(put: Put): void {
    const hull = [
        [-0.2, 0.34],
        [-0.14, 0.24],
        [0.3, 0.23],
        [0.47, 0.38],
        [0.34, 0.29],
        [-0.11, 0.3],
    ] as const;
    for (const side of [-1, 1]) profile(put, DARK_WOOD, hull, 0.025, side * 0.075);
    put(new BoxGeometry(0.14, 0.04, 0.4), WOOD, [0, 0.26, 0.08]);
    rope(
        put,
        DARK_WOOD,
        [
            [0, 0.26, -0.02],
            [0, 0.88, -0.08],
        ],
        0.022,
    );
    const sail = [
        [-0.02, 0.33],
        [-0.04, 0.9],
        [-0.14, 0.87],
        [-0.2, 0.7],
        [-0.16, 0.5],
    ] as const;
    profile(put, '#c9a070', sail, 0.014);
    for (const side of [-1, 1]) {
        const garland: Point[] = [];
        for (let i = 0; i <= 17; i++) {
            const t = i / 17;
            const x = side * (0.015 + t * 0.125);
            garland.push([x, 0.84 - t * 0.55, -0.07 + t * 0.16]);
        }
        blooms(put, garland, ['#e0456a', '#f4f2ee', '#f2b21c'], 0.022);
    }
}

// Moana's canoe riding a great wave of carved wood.
function moanaCanoe({ put, bulb }: Decor): void {
    base(put, 0.9, 0.33, 0.06, DARK_WOOD, WOOD);
    const wave = [
        [-0.43, 0.07],
        [0.4, 0.07],
        [0.45, 0.17],
        [0.33, 0.24],
        [0.14, 0.18],
        [-0.04, 0.24],
        [-0.2, 0.2],
        [-0.3, 0.3],
        [-0.43, 0.24],
    ] as const;
    profile(put, WOOD, wave, 0.28);
    carvedWaves(put);
    oceanScreen(put);
    canoeAndSail(put);
    const moana = { coat: '#b3362e', gown: '#f0e4c4', hair: BLACK, skin: TAN, size: 1.25 };
    person(put, [0, 0.28, 0.15], moana);
    put(new ConeGeometry(0.06, 0.1, 9, 1, true), '#f0e4c4', [0, 0.34, 0.15]);
    around(6, (angle) => {
        const at: Point = [Math.sin(angle) * 0.032, 0.555, 0.15 + Math.cos(angle) * 0.032];
        put(new OctahedronGeometry(0.016), '#e0362a', at);
    });
    for (const side of [-1, 1]) {
        bulb([side * 0.17, 0.3, -0.29], '#7ae0d8', 1.5);
        bulb([side * 0.12, 0.72, -0.31], '#bff0e8', 1.3);
        bulb([side * 0.12, 0.25, 0.37], '#ffc877', 1.3);
    }
}

function palm(put: Put, [x, y, z]: Point, tall: number): void {
    const lean = x > 0 ? 0.02 : -0.02;
    rope(
        put,
        '#8a6a40',
        [
            [x, y, z],
            [x + lean * 0.3, y + tall * 0.55, z],
            [x + lean, y + tall, z],
        ],
        0.022,
    );
    around(6, (angle) => {
        const frond = new OctahedronGeometry(0.052).scale(0.32, 0.16, 1);
        const at: Point = [x + lean + Math.sin(angle) * 0.04, y + tall, z + Math.cos(angle) * 0.04];
        put(frond, '#3f7a35', at, (leaf) => {
            leaf.rotation.set(0.35, angle, 0, 'YXZ');
        });
    });
}

function maui(put: Put, [x, y, z]: Point): void {
    for (const side of [-1, 1]) {
        put(new CylinderGeometry(0.028, 0.022, 0.1, 6), TAN, [x + side * 0.035, y + 0.05, z]);
        put(
            new CylinderGeometry(0.024, 0.03, 0.13, 6),
            TAN,
            [x + side * 0.098, y + 0.2, z],
            (a) => {
                a.rotation.z = side * 0.75;
            },
        );
    }
    put(new ConeGeometry(0.075, 0.08, 9, 1, true), '#5a9a35', [x, y + 0.11, z]);
    put(new CylinderGeometry(0.082, 0.05, 0.13, 9), TAN, [x, y + 0.19, z]);
    put(new TorusGeometry(0.05, 0.008, 3, 10), CREAM, [x, y + 0.245, z + 0.035], (necklace) => {
        necklace.rotation.x = 1.0;
    });
    put(new IcosahedronGeometry(0.047, 1), TAN, [x, y + 0.29, z]);
    put(new IcosahedronGeometry(0.062, 1), BLACK, [x, y + 0.305, z - 0.028]);
}

// The demigod's great fish hook, held up beside him.
function fishHook(put: Put): void {
    const hook: Point[] = [
        [0.158, 0.3, 0.05],
        [0.16, 0.54, 0.05],
    ];
    for (let i = 1; i <= 8; i++) {
        const turn = (i / 8) * Math.PI * 1.35;
        hook.push([0.112 + Math.cos(turn) * 0.048, 0.54 + Math.sin(turn) * 0.085, 0.05]);
    }
    rope(put, '#f0e0b8', hook, 0.035);
    put(new OctahedronGeometry(0.03), '#f0e0b8', [0.078, 0.48, 0.05]);
}

// A wave of dark rock with palms, where Maui shows off his hook.
function mauiRock({ put, bulb }: Decor): void {
    base(put, 0.48, 0.33, 0.05, '#3a3d40', '#2a8a9a');
    for (const [x, y, z, size] of [
        [0, 0.12, -0.02, 0.12],
        [-0.08, 0.1, 0.11, 0.075],
        [0.08, 0.1, 0.1, 0.075],
        [0, 0.19, -0.13, 0.1],
        [0, 0.33, -0.18, 0.075],
        [0, 0.42, -0.13, 0.05],
    ] as const)
        put(new IcosahedronGeometry(size, 0), '#55585c', [x, y, z], (rock) => {
            rock.rotation.set(z * 9, y * 7, 0);
        });
    for (const side of [-1, 1]) {
        palm(put, [side * 0.082, 0.12, -0.15], side > 0 ? 0.36 : 0.44);
        bulb([side * 0.15, 0.1, 0.22], '#ff9ac0', 1.4);
        bulb([side * 0.12, 0.27, -0.12], '#7ae0d8', 1.3);
    }
    const flowers: Point[] = [];
    for (let i = 0; i < 20; i++) {
        const side = i % 2 ? 1 : -1;
        flowers.push([side * (0.11 + (i % 3) * 0.015), 0.08 + (i % 4) * 0.012, 0.21 - i * 0.022]);
    }
    blooms(put, flowers, ['#e0567a', '#ffb02e', '#e0567a', '#4a9a3a'], 0.028);
    maui(put, [0, 0.21, 0.02]);
    fishHook(put);
    put(new IcosahedronGeometry(0.038, 1).scale(1, 0.85, 1.25), '#f0a8a0', [-0.05, 0.13, 0.19]);
    put(new IcosahedronGeometry(0.026, 1), '#f0a8a0', [-0.05, 0.17, 0.225]);
}

// A round iron bandstand on a cream stone terrace, filled with marigolds.
function bandstand(put: Put, bulb: Decor['bulb']): void {
    const z = 0.31;
    put(new CylinderGeometry(0.165, 0.172, 0.09, 10), CREAM, [0, 0.085, z]);
    put(new CylinderGeometry(0.11, 0.12, 0.07, 8), CREAM, [0, 0.165, z]);
    around(12, (angle, i) => {
        const at: Point = [Math.sin(angle) * 0.14, 0.15, z + Math.cos(angle) * 0.14];
        put(new IcosahedronGeometry(0.028, 0), i % 2 ? MARIGOLD : '#e87a0c', at);
    });
    around(6, (turn) => {
        const angle = turn + Math.PI / 6;
        const [x, away] = [Math.sin(angle) * 0.105, Math.cos(angle) * 0.105];
        put(new CylinderGeometry(0.008, 0.008, 0.33, 5), '#3f6b55', [x, 0.36, z + away]);
        put(new OctahedronGeometry(0.03), MARIGOLD, [x * 0.9, 0.49, z + away * 0.9]);
    });
    put(new CylinderGeometry(0.135, 0.135, 0.04, 12), '#3f6b55', [0, 0.54, z]);
    put(new TorusGeometry(0.128, 0.012, 4, 14), MARIGOLD, [0, 0.515, z], (swag) => {
        swag.rotation.x = Math.PI / 2;
    });
    const dome = new SphereGeometry(0.12, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    put(dome.scale(1, 0.8, 1), '#d9a47a', [0, 0.56, z]);
    put(new ConeGeometry(0.02, 0.07, 6), '#3f6b55', [0, 0.68, z]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.03, 0.04, 0.03), '#2a2a26', [side * 0.11, 0.22, z + 0.11]);
        bulb([side * 0.11, 0.225, z + 0.13], '#ffc060', 1.6);
    }
    const suit = '#7a1f2a';
    person(put, [0, 0.2, z], { coat: suit, legs: suit, skin: TAN, hair: BLACK, size: 1.15 });
    put(new CylinderGeometry(0.058, 0.058, 0.01, 10), suit, [0, 0.45, z]);
    put(new CylinderGeometry(0.022, 0.028, 0.03, 8), suit, [0, 0.47, z]);
    put(new BoxGeometry(0.11, 0.03, 0.016), WHITE, [0.015, 0.34, z + 0.05], (guitar) => {
        guitar.rotation.z = 0.6;
    });
}

function marigoldBridge(put: Put, random: () => number): void {
    const arch = [
        [-0.24, 0.05],
        [-0.22, 0.34],
        [-0.04, 0.37],
        [0.13, 0.29],
        [0.2, 0.05],
        [0.11, 0.05],
        [0.06, 0.19],
        [-0.03, 0.24],
        [-0.12, 0.2],
        [-0.14, 0.05],
    ] as const;
    profile(put, '#e87a0c', arch, 0.25);
    const petals: Point[] = [];
    for (let i = 0; i < 44; i++) {
        const t = random();
        const z = -0.22 + t * 0.38;
        const top = 0.36 - Math.max(0, z + 0.04) * 0.5;
        const side = i % 2 ? 1 : -1;
        petals.push(
            i % 3
                ? [side * 0.128, top - random() * 0.09, z]
                : [(random() - 0.5) * 0.24, top + 0.008, z],
        );
    }
    blooms(put, petals, [MARIGOLD, '#ffb72a', '#e8660c'], 0.03);
}

function sugarSkull(put: Put, [x, y, z]: Point): void {
    put(new IcosahedronGeometry(0.055, 1).scale(1, 0.95, 0.6), '#bfe8e8', [x, y, z]);
    put(new BoxGeometry(0.05, 0.035, 0.03), '#bfe8e8', [x, y - 0.052, z]);
    for (const side of [-1, 1])
        put(new OctahedronGeometry(0.018), '#2a2a5a', [x + side * 0.022, y - 0.002, z + 0.033]);
    for (const [across, up, colour] of [
        [-0.05, 0.045, '#2ab06a'],
        [0, 0.066, '#f2b21c'],
        [0.05, 0.045, '#2ab06a'],
    ] as const)
        put(new OctahedronGeometry(0.026).scale(0.7, 1.5, 0.5), colour, [x + across, y + up, z]);
}

// The stage of the Land of the Dead, with its purple curtain and gate posts.
function proscenium(put: Put, bulb: Decor['bulb']): void {
    const z = -0.46;
    put(new BoxGeometry(0.33, 0.24, 0.15), '#c9a878', [0, 0.17, -0.38]);
    put(new BoxGeometry(0.345, 0.025, 0.17), '#c43b7c', [0, 0.3, -0.38]);
    put(new BoxGeometry(0.25, 0.4, 0.02), '#3b2a7a', [0, 0.51, z]);
    for (let i = -3; i <= 3; i++)
        put(new CylinderGeometry(0.014, 0.018, 0.39, 5), '#4a3694', [i * 0.036, 0.505, z + 0.012]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.05, 0.49, 0.05), '#ee8a2a', [side * 0.147, 0.555, z + 0.01]);
        put(new BoxGeometry(0.064, 0.025, 0.064), '#e86a8a', [side * 0.147, 0.81, z + 0.01]);
        put(new IcosahedronGeometry(0.022, 0), '#f2c232', [side * 0.147, 0.842, z + 0.01]);
        bulb([side * 0.147, 0.7, z + 0.045], '#ffc060', 1.5);
        bulb([side * 0.147, 0.45, z + 0.045], '#ff8ad0', 1.3);
    }
    const crown = [
        [-0.125, 0.69],
        [-0.125, 0.76],
        [-0.06, 0.8],
        [0.06, 0.8],
        [0.125, 0.76],
        [0.125, 0.69],
        [0.06, 0.74],
        [-0.06, 0.74],
    ] as const;
    plate(put, '#e86a8a', crown, 0.035, [0, 0, z + 0.012]);
    sugarSkull(put, [0, 0.83, z + 0.02]);
}

function hectorAndImelda(put: Put): void {
    const bone = '#eceae0';
    const straw = '#d9b46a';
    person(put, [0.055, 0.31, -0.38], { coat: '#6b4a3a', legs: '#4a3a5a', skin: bone, size: 1.1 });
    put(new CylinderGeometry(0.048, 0.048, 0.008, 10), straw, [0.055, 0.55, -0.38]);
    put(new CylinderGeometry(0.02, 0.025, 0.028, 8), straw, [0.055, 0.565, -0.38]);
    put(new BoxGeometry(0.085, 0.028, 0.016), '#a5652c', [0.055, 0.44, -0.34], (guitar) => {
        guitar.rotation.z = 0.45;
    });
    const imelda = { coat: '#7a3ab0', gown: '#7a3ab0', hair: BLACK, skin: bone, size: 1.1 };
    person(put, [-0.055, 0.31, -0.38], imelda);
    put(new ConeGeometry(0.066, 0.13, 9, 1, true), '#8a4ac0', [-0.055, 0.375, -0.38]);
}

// Miguel's bandstand, a bridge of marigold petals and the family's stage, in one.
function cocoBandstand({ put, bulb, random }: Decor): void {
    base(put, 1.03, 0.33, 0.04, '#6a3a6a', CREAM);
    bandstand(put, bulb);
    marigoldBridge(put, random);
    proscenium(put, bulb);
    hectorAndImelda(put);
}

export const MAGIC_HAPPENS: readonly Unit[] = [
    { walk: [entourageDancer], rows: 5 },
    { float: mickeyHat, long: 0.77 },
    { float: moanaCanoe, long: 0.93 },
    { float: mauiRock, long: 0.51 },
    { walk: [ribbonDancer], rows: 4 },
    { float: cocoBandstand, long: 1.04 },
    { walk: [marigoldDancer], rows: 4 },
    { float: frozenIceMountain, long: 1 },
    { float: encantoCandle, long: 0.58 },
    { walk: [genie, tinkerBell, pinocchio, fairyGodmother], rows: 6 },
    { float: cinderellaCoach, long: 0.58 },
    { float: swordInTheStone, long: 0.67 },
    { float: princessAndTheFrog, long: 0.7 },
    { float: sleepingBeautyTurrets, long: 0.77 },
];
