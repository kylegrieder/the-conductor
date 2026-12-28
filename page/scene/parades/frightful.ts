import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import type { Decor } from '../decor/kit';
import { person } from '../parade-figures';
import { around, type Put } from '../pieces';
import { addTimber, type Point } from '../timber';
import { base, type Unit } from './kit';
import { dragonCauldron, redIron, seaWitch, swampConjurer } from './frightful-villains';

const [BLACK, BONE, STONE, ORANGE] = ['#17151c', '#e9e6f4', '#8d8a86', '#ff8a1f'];
const [HIDE, NIGHT, MOSS] = ['#1b1a20', '#3b3a66', '#56707c'];
const [LAVENDER, TRIM, SLATE, BRICK] = ['#b9a6dd', '#d9ccf2', '#4a3f86', '#8a5048'];

function horse({ put, bulb }: Decor): void {
    put(new SphereGeometry(0.05, 9, 7).scale(1, 1.05, 1.75), HIDE, [0, 0.16, -0.025]);
    addTimber(put, HIDE, [0, 0.17, 0.04], [0, 0.265, 0.096], 0.042, 0.055);
    addTimber(put, HIDE, [0, 0.275, 0.09], [0, 0.215, 0.14], 0.036, 0.04);
    for (const side of [-1, 1]) {
        put(new ConeGeometry(0.009, 0.03, 4), HIDE, [side * 0.014, 0.3, 0.09]);
        put(new IcosahedronGeometry(0.006, 0), '#ff4a2a', [side * 0.02, 0.265, 0.11]);
        bulb([side * 0.022, 0.265, 0.113], '#ff5a2a', 1.1);
    }
    // One foreleg is lifted, so that the horse steps high.
    for (const [x, z, knee, foot] of [
        [-0.028, 0.05, [0.075, 0.075], [0.085, 0.006]],
        [0.028, 0.05, [0.11, 0.11], [0.09, 0.06]],
        [-0.028, -0.09, [-0.11, 0.08], [-0.095, 0.006]],
        [0.028, -0.09, [-0.085, 0.08], [-0.125, 0.006]],
    ] as const) {
        addTimber(put, HIDE, [x, 0.155, z], [x, knee[1], knee[0]], 0.022);
        addTimber(put, HIDE, [x, knee[1], knee[0]], [x, foot[1], foot[0]], 0.015);
        put(new BoxGeometry(0.02, 0.014, 0.022), '#3a363e', [x, foot[1], foot[0]]);
    }
    addTimber(put, '#0d0c10', [0, 0.19, -0.1], [0, 0.11, -0.146], 0.026);
}

function headlessHorseman(decor: Decor): void {
    const { put, bulb, pumpkin } = decor;
    const coat = '#77763f';
    horse(decor);
    put(new BoxGeometry(0.108, 0.02, 0.09), '#7a2430', [0, 0.208, -0.02]);
    put(new CylinderGeometry(0.03, 0.062, 0.09, 8), coat, [0, 0.252, -0.02]);
    put(new CylinderGeometry(0.036, 0.028, 0.07, 8), coat, [0, 0.318, -0.015]);
    // The collar stands empty where a head should be.
    put(new CylinderGeometry(0.03, 0.022, 0.026, 8, 1, true), '#efe9d8', [0, 0.366, -0.015]);
    put(new CylinderGeometry(0.014, 0.014, 0.006, 8), '#5a1018', [0, 0.356, -0.015]);
    const cape = '#5b3270';
    addTimber(put, cape, [0, 0.35, -0.035], [0, 0.285, -0.095], 0.09, 0.012);
    addTimber(put, cape, [0, 0.287, -0.093], [0, 0.262, -0.146], 0.115, 0.01);
    for (const side of [-1, 1]) {
        addTimber(put, BLACK, [side * 0.055, 0.21, -0.01], [side * 0.058, 0.13, 0.025], 0.018);
    }
    addTimber(put, coat, [-0.03, 0.335, 0], [-0.015, 0.27, 0.055], 0.018);
    addTimber(put, coat, [0.03, 0.335, -0.01], [0.085, 0.37, 0.01], 0.018);
    pumpkin([0.09, 0.368, 0.012], 0.033);
    bulb([0.09, 0.4, 0.04], ORANGE, 1.2);
}

function webbing(put: Put, [x, y, z]: Point, size: number, colour = '#eef0f8'): void {
    const tip = (i: number, share: number): Point => {
        const angle = (i / 8) * Math.PI * 2;
        return [x + Math.sin(angle) * size * share, y + Math.cos(angle) * size * share, z];
    };
    for (let i = 0; i < 8; i++) {
        addTimber(put, colour, [x, y, z], tip(i, 1), 0.0045);
        for (const share of [0.45, 0.8])
            addTimber(put, colour, tip(i, share), tip(i + 1, share), 0.0035);
    }
}

function sheetGhost(put: Put, [x, y, z]: Point, size: number): void {
    put(new ConeGeometry(size * 0.75, size * 2, 7), BONE, [x, y, z]);
    put(new IcosahedronGeometry(size * 0.55, 1), BONE, [x, y + size * 0.55, z]);
    for (const side of [-1, 1]) {
        const eye: Point = [x + side * size * 0.2, y + size * 0.65, z + size * 0.52];
        put(new IcosahedronGeometry(size * 0.12, 0), BLACK, eye);
    }
}

// The orange scrollwork that frames the sign, curl upon curl.
function scrolls(put: Put): void {
    const curl = (x: number, y: number, size: number, start: number) =>
        put(new TorusGeometry(size, 0.009, 4, 9, 4.6), ORANGE, [x, y, -0.02], (piece) => {
            piece.rotation.z = start;
        });
    for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++)
            curl(side * 0.14, 0.15 + i * 0.085, 0.033, side * (i % 2 ? 1.6 : -0.9));
        curl(side * 0.105, 0.51, 0.038, side > 0 ? -0.4 : 2);
        curl(side * 0.045, 0.545, 0.032, side > 0 ? 2.4 : -1.8);
    }
    curl(0, 0.59, 0.028, -0.7);
    for (const side of [-1, 1]) {
        addTimber(put, ORANGE, [side * 0.135, 0.09, -0.02], [side * 0.135, 0.48, -0.02], 0.016);
        addTimber(put, ORANGE, [side * 0.135, 0.48, -0.02], [0, 0.56, -0.02], 0.018);
    }
}

function marquee({ put, bulb, pumpkin }: Decor): void {
    base(put, 0.38, 0.35, 0.055, '#4a4650', '#9aa36a');
    for (let i = 0; i < 3; i++)
        put(
            new BoxGeometry(0.17 - i * 0.012, 0.022, 0.13 - i * 0.042),
            i % 2 ? '#4a4460' : '#2e2b38',
            [0, 0.084 + i * 0.022, 0.1 - i * 0.021],
        );
    for (const side of [-1, 1]) {
        for (let i = 0; i < 6; i++)
            put(new BoxGeometry(0.058, 0.058, 0.058), i % 2 ? STONE : '#a5a29e', [
                side * 0.092,
                0.105 + i * 0.06,
                -0.02,
            ]);
        put(new BoxGeometry(0.074, 0.018, 0.074), '#b5b2ae', [side * 0.092, 0.446, -0.02]);
        put(new BoxGeometry(0.056, 0.05, 0.056), '#3a3346', [side * 0.138, 0.095, 0.14]);
        pumpkin([side * 0.138, 0.118, 0.14], 0.036);
        sheetGhost(put, [side * 0.125, 0.565, -0.02], 0.033);
    }
    scrolls(put);
    webbing(put, [0, 0.45, -0.03], 0.095);
    put(new IcosahedronGeometry(0.02, 0), BLACK, [0, 0.455, -0.02]);
    webbing(put, [0, 0.16, -0.035], 0.07, '#cfd8ff');
    // A lit panel stands for the sign and its words.
    for (const [y, wide, high] of [
        [0.352, 0.21, 0.07],
        [0.29, 0.14, 0.055],
        [0.232, 0.17, 0.06],
    ] as const) {
        put(new BoxGeometry(wide + 0.012, high + 0.012, 0.012), '#5a2470', [0, y, 0.014]);
        put(new BoxGeometry(wide - 0.014, high - 0.022, 0.012), '#ffd23a', [0, y, 0.022]);
        for (const x of [-0.3, 0.3]) bulb([x * wide, y, 0.034], '#ffc83a', 1.3);
    }
}

// A plump pumpkin-headed mayor in a tall hat and a sash.
function mayor(put: Put): void {
    put(new CylinderGeometry(0.028, 0.045, 0.085, 8), '#2b2733', [0, 0.285, -0.035]);
    addTimber(put, '#d8363a', [-0.028, 0.32, -0.004], [0.03, 0.26, 0.002], 0.014);
    put(new SphereGeometry(0.042, 9, 7).scale(1.15, 0.95, 1), '#f08a2a', [0, 0.358, -0.03]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.014, 0.014, 0.008), '#ffe070', [side * 0.018, 0.366, 0.012]);
        addTimber(put, '#2b2733', [side * 0.03, 0.31, -0.03], [side * 0.03, 0.262, 0.03], 0.018);
    }
    put(new BoxGeometry(0.044, 0.008, 0.008), '#ffe070', [0, 0.338, 0.01]);
    put(new CylinderGeometry(0.042, 0.042, 0.008, 10), BLACK, [0, 0.398, -0.03]);
    put(new CylinderGeometry(0.023, 0.027, 0.055, 8), BLACK, [0, 0.428, -0.03]);
}

function cabin(put: Put): void {
    const paint = '#6a57a6';
    for (const side of [-1, 1]) {
        for (const z of [-0.11, 0.025])
            put(new BoxGeometry(0.018, 0.27, 0.018), paint, [side * 0.082, 0.355, z]);
        put(new BoxGeometry(0.014, 0.09, 0.13), paint, [side * 0.082, 0.26, -0.043]);
    }
    put(new BoxGeometry(0.17, 0.27, 0.012), '#9a1f2e', [0, 0.355, -0.115]);
    put(new BoxGeometry(0.2, 0.024, 0.17), paint, [0, 0.5, -0.043]);
    put(new CylinderGeometry(0.008, 0.008, 0.05, 5), STONE, [0, 0.535, -0.043]);
    put(new CylinderGeometry(0.058, 0.012, 0.09, 9), '#c9ced3', [0, 0.58, -0.01], (horn) => {
        horn.rotation.x = -Math.PI / 2;
    });
    put(new CylinderGeometry(0.048, 0.048, 0.006, 9), '#2a2440', [0, 0.58, 0.033], (mouth) => {
        mouth.rotation.x = Math.PI / 2;
    });
}

function mayorsCar({ put, bulb }: Decor): void {
    const paint = '#5a4a8a';
    put(new BoxGeometry(0.19, 0.09, 0.25), paint, [0, 0.12, -0.05]);
    put(new BoxGeometry(0.11, 0.095, 0.13), paint, [0, 0.125, 0.125]);
    put(new BoxGeometry(0.19, 0.08, 0.02), paint, [0, 0.2, 0.066]);
    put(new BoxGeometry(0.08, 0.095, 0.012), '#c9ced3', [0, 0.128, 0.195]);
    for (let i = -2; i <= 2; i++)
        put(new BoxGeometry(0.006, 0.075, 0.006), '#2a2440', [i * 0.014, 0.122, 0.203]);
    put(new BoxGeometry(0.27, 0.022, 0.022), '#9aa0ac', [0, 0.065, 0.205]);
    for (const side of [-1, 1]) {
        put(new SphereGeometry(0.026, 8, 6), '#ffb040', [side * 0.09, 0.14, 0.18]);
        bulb([side * 0.09, 0.14, 0.212], '#ffb040', 2.2);
        for (const z of [-0.115, 0.13]) {
            const wheel = new CylinderGeometry(0.055, 0.055, 0.032, 11);
            put(wheel, BLACK, [side * 0.12, 0.056, z], (piece) => {
                piece.rotation.z = Math.PI / 2;
            });
            put(new BoxGeometry(0.008, 0.03, 0.03), '#c9ced3', [side * 0.137, 0.056, z]);
            const guard = new TorusGeometry(0.064, 0.012, 4, 8, Math.PI);
            put(guard, '#40306a', [side * 0.12, 0.056, z], (piece) => {
                piece.rotation.y = Math.PI / 2;
            });
        }
        put(new BoxGeometry(0.04, 0.014, 0.13), '#40306a', [side * 0.115, 0.075, 0.008]);
        bulb([side * 0.07, 0.49, 0.042], '#7a8cff', 1.2);
        bulb([side * 0.07, 0.19, -0.19], '#ff4a3a', 1);
    }
    cabin(put);
    mayor(put);
    bulb([0, 0.475, 0.02], '#c9a6ff', 1);
}

// A tapering tower of rough stones.
function stonePost(put: Put, [x, y, z]: Point, tall: number): void {
    const blocks = 5;
    for (let i = 0; i < blocks; i++) {
        const radius = 0.029 - i * 0.0022;
        put(
            new CylinderGeometry(radius * 0.94, radius, tall / blocks - 0.005, 6),
            i % 2 ? MOSS : '#688a80',
            [x, y + ((i + 0.5) * tall) / blocks, z],
            (block) => {
                block.rotation.y = i * 0.6;
            },
        );
    }
    put(new CylinderGeometry(0.026, 0.022, 0.018, 6), '#7a96a0', [x, y + tall + 0.008, z]);
}

// A bare bush of crooked twigs.
function twigs(put: Put, [x, y, z]: Point, tall: number): void {
    for (const [lean, reach, share] of [
        [-0.038, 0.012, 0.8],
        [0, -0.02, 1],
        [0.032, 0.022, 0.72],
    ] as const) {
        const top: Point = [x + lean, y + tall * share, z + reach];
        addTimber(put, '#8a7286', [x, y, z], top, 0.006);
        addTimber(
            put,
            '#8a7286',
            [x + lean / 2, y + (tall * share) / 2, z + reach / 2],
            [x - lean / 3, y + tall * share * 0.85, z - reach],
            0.004,
        );
    }
}

// A tall stitched scarecrow, who bows to a dancer with moth wings.
function courtingCouple(put: Put): void {
    const [suit, sack] = ['#6b3f2a', '#d8b878'];
    for (const side of [-1, 1])
        addTimber(
            put,
            suit,
            [0.052 + side * 0.016, 0.12, 0.22],
            [0.052 + side * 0.01, 0.23, 0.215],
            0.014,
        );
    addTimber(put, suit, [0.052, 0.225, 0.215], [0.044, 0.32, 0.225], 0.04, 0.024);
    put(new BoxGeometry(0.014, 0.06, 0.008), ORANGE, [0.047, 0.28, 0.236]);
    put(new IcosahedronGeometry(0.031, 1), sack, [0.04, 0.352, 0.23]);
    put(new CylinderGeometry(0.046, 0.046, 0.007, 9), '#3a2a22', [0.04, 0.377, 0.23]);
    put(new ConeGeometry(0.024, 0.06, 7), '#3a2a22', [0.047, 0.408, 0.23], (hat) => {
        hat.rotation.z = -0.3;
    });
    for (const side of [-1, 1]) {
        put(new IcosahedronGeometry(0.006, 0), BLACK, [0.04 + side * 0.012, 0.357, 0.26]);
        addTimber(
            put,
            '#e8c860',
            [0.045 + side * 0.022, 0.31, 0.225],
            [0.01 + side * 0.012, 0.27, 0.245],
            0.01,
        );
    }
    const [x, z] = [-0.038, 0.228];
    person(put, [x, 0.115, z], { coat: '#2fa58c', gown: '#2fa58c', hair: '#f0d06a' });
    for (const side of [-1, 1])
        put(
            new IcosahedronGeometry(0.038, 0).scale(0.7, 1.1, 0.18),
            '#cdeedd',
            [x + side * 0.038, 0.265, z - 0.025],
            (wing) => {
                wing.rotation.z = -side * 0.55;
            },
        );
}

// A little ghost cat beside a blue house, under the arch on the right.
function ghostCat({ put, bulb }: Decor): void {
    put(new ConeGeometry(0.036, 0.07, 8), BONE, [0.128, 0.13, 0.015]);
    put(new IcosahedronGeometry(0.027, 1), BONE, [0.134, 0.168, 0.02]);
    for (const side of [-1, 1]) {
        put(new ConeGeometry(0.009, 0.028, 4), BONE, [0.134, 0.197, 0.02 + side * 0.016]);
        put(new IcosahedronGeometry(0.005, 0), BLACK, [0.16, 0.174, 0.02 + side * 0.01]);
    }
    put(new IcosahedronGeometry(0.007, 0), '#5aff7a', [0.163, 0.162, 0.02]);
    bulb([0.168, 0.162, 0.02], '#5aff7a', 0.9);
    put(new BoxGeometry(0.052, 0.07, 0.05), '#2a48d0', [0.14, 0.115, -0.07]);
    put(new CylinderGeometry(0.001, 0.046, 0.04, 4), '#20309a', [0.14, 0.17, -0.07], (roof) => {
        roof.rotation.y = Math.PI / 4;
    });
}

// How high the arch under the stair reaches at a place along it.
const archAt = (z: number): number => 0.055 + 0.19 * Math.max(0, 1 - ((z + 0.13) / 0.2) ** 2);

// Front steps, then a stair that climbs over an arch to a high landing at the back.
function stair({ put, bulb }: Decor): void {
    for (let i = 0; i < 14; i++) {
        const z = 0.34 - i * 0.047;
        const top = 0.085 + i * 0.019;
        const green = i < 7;
        put(new BoxGeometry(0.15, 0.028, 0.05), green ? '#4a9a6a' : '#3f5cb0', [0, top, z]);
        const edge = top + 0.012;
        addTimber(
            put,
            green ? '#6aff7a' : '#5a8aff',
            [-0.065, edge, z + 0.026],
            [0.065, edge, z + 0.026],
            0.006,
        );
        if (i % 3 === 1) bulb([0, top, z + 0.034], green ? '#39e04a' : '#4a7aff', 1.1);
        const low = archAt(z);
        for (const side of [-1, 1])
            put(new BoxGeometry(0.03, top + 0.03 - low, 0.047), i % 2 ? MOSS : '#4c6288', [
                side * 0.09,
                (top + 0.03 + low) / 2,
                z,
            ]);
    }
    for (let i = 0; i < 8; i++) {
        const [a, b] = [0.07 - i * 0.05, 0.02 - i * 0.05];
        for (const side of [-0.108, 0.108])
            addTimber(put, '#8ab0a8', [side, archAt(a), a], [side, archAt(b), b], 0.014);
    }
    put(new BoxGeometry(0.21, 0.035, 0.12), MOSS, [0, 0.345, -0.37]);
    for (const x of [-0.07, 0.07])
        put(new BoxGeometry(0.035, 0.28, 0.035), '#4c6288', [x, 0.19, -0.4]);
}

function scarecrowStair(decor: Decor): void {
    const { put, bulb, pumpkin } = decor;
    base(put, 0.92, 0.345, 0.045, '#35506a', '#6a8a7a');
    stair(decor);
    for (const side of [-1, 1]) {
        stonePost(put, [side * 0.135, 0.06, 0.3], 0.37);
        stonePost(put, [side * 0.075, 0.36, -0.41], 0.21);
        twigs(put, [side * 0.135, 0.06, -0.19], 0.3);
        bulb([side * 0.135, 0.445, 0.3], '#4a9aff', 1.3);
    }
    courtingCouple(put);
    ghostCat(decor);
    for (const [x, y, z, size, lit] of [
        [0.13, 0.065, 0.39, 0.037, true],
        [-0.13, 0.065, 0.39, 0.03, true],
        [0.055, 0.29, -0.13, 0.026, true],
        [-0.05, 0.362, -0.36, 0.03, true],
    ] as const)
        pumpkin([x, y, z], size, 0, lit);
    put(new ConeGeometry(0.07, 0.1, 8), SLATE, [0, 0.56, -0.41]);
    for (const x of [-0.03, 0.03])
        put(new BoxGeometry(0.014, 0.16, 0.014), SLATE, [x, 0.44, -0.42]);
    bulb([0, 0.5, -0.36], '#ff7ac0', 1.4);
}

function column(put: Put, [x, y, z]: Point, tall: number): void {
    put(new CylinderGeometry(0.016, 0.019, tall, 8), TRIM, [x, y + tall / 2, z]);
    for (const at of [0.008, tall - 0.008])
        put(new BoxGeometry(0.044, 0.016, 0.044), TRIM, [x, y + at, z]);
}

// The tall blue window, which looks out to one side of the house.
function tallWindow({ put, bulb }: Decor, side: number): void {
    const face = (wide: number, high: number, colour: string, z: number, y: number, out: number) =>
        put(new BoxGeometry(0.008, high, wide), colour, [side * out, y, z]);
    face(0.13, 0.23, '#2a7aff', -0.09, 0.265, 0.108);
    for (const z of [-0.112, -0.068]) face(0.005, 0.23, TRIM, z, 0.265, 0.114);
    for (const y of [0.21, 0.265, 0.32]) face(0.13, 0.005, TRIM, -0.09, y, 0.114);
    for (const z of [-0.19, 0.01]) face(0.05, 0.245, SLATE, z, 0.265, 0.111);
    for (const z of [-0.13, -0.05]) {
        face(0.014, 0.04, '#ffd27a', z, 0.17, 0.117);
        bulb([side * 0.125, 0.2, z], '#ffc061', 1.1);
    }
    bulb([side * 0.125, 0.33, -0.09], '#6ab0ff', 1.6);
}

function portico({ put, bulb }: Decor): void {
    for (const x of [-0.13, -0.052, 0.052, 0.13]) column(put, [x, 0.1, 0.075], 0.32);
    put(new BoxGeometry(0.31, 0.045, 0.34), TRIM, [0, 0.44, -0.075]);
    // The gable is a triangle that faces forward, with the roof laid over it.
    const gable = new CylinderGeometry(0.1, 0.1, 0.33, 3).rotateX(-Math.PI / 2);
    put(gable, LAVENDER, [0, 0.505, -0.075], (piece) => {
        piece.scale.set(1.72, 0.9, 1);
    });
    for (const side of [-1, 1]) {
        addTimber(put, SLATE, [side * 0.165, 0.462, -0.075], [0, 0.556, -0.075], 0.342, 0.012);
        addTimber(put, TRIM, [side * 0.155, 0.468, 0.093], [0, 0.556, 0.093], 0.012);
    }
    put(new CylinderGeometry(0.026, 0.026, 0.01, 10), '#2a7aff', [0, 0.497, 0.092], (round) => {
        round.rotation.x = Math.PI / 2;
    });
    bulb([0, 0.497, 0.11], '#6ab0ff', 1);
    put(new BoxGeometry(0.075, 0.07, 0.075), LAVENDER, [0, 0.585, -0.12]);
    put(new ConeGeometry(0.066, 0.06, 4).rotateY(Math.PI / 4), SLATE, [0, 0.65, -0.12]);
}

function gatePier({ put, bulb }: Decor, x: number): void {
    put(new BoxGeometry(0.056, 0.19, 0.056), BRICK, [x, 0.155, 0.19]);
    put(new BoxGeometry(0.07, 0.018, 0.07), TRIM, [x, 0.258, 0.19]);
    put(new BoxGeometry(0.008, 0.05, 0.004), '#3f8a78', [x, 0.17, 0.22]);
    put(new CylinderGeometry(0.006, 0.01, 0.045, 5), BLACK, [x, 0.29, 0.19]);
    put(new BoxGeometry(0.032, 0.042, 0.032), '#ffb050', [x, 0.33, 0.19]);
    put(new ConeGeometry(0.03, 0.026, 4).rotateY(Math.PI / 4), BLACK, [x, 0.364, 0.19]);
    bulb([x, 0.33, 0.212], '#ffa040', 1.8);
}

// A drifting spirit in a long robe, with loose hair and no legs.
function spirit(put: Put, [x, y, z]: Point, robe: string): void {
    person(put, [x, y, z], { coat: robe, gown: robe, skin: '#bfe6e0', hair: '#e4ecff' });
}

function mansion(decor: Decor): void {
    const { put, bulb } = decor;
    base(put, 0.66, 0.35, 0.055, BRICK, '#6a5a8a');
    put(new BoxGeometry(0.2, 0.35, 0.22), LAVENDER, [0, 0.25, -0.09]);
    for (const side of [-1, 1]) {
        tallWindow(decor, side);
        gatePier(decor, side * 0.135);
        column(put, [side * 0.13, 0.1, -0.23], 0.32);
    }
    portico(decor);
    put(new BoxGeometry(0.075, 0.2, 0.008), '#2a7aff', [0, 0.23, 0.024]);
    put(new BoxGeometry(0.005, 0.2, 0.008), TRIM, [0, 0.23, 0.03]);
    bulb([0, 0.27, 0.045], '#6ab0ff', 1.6);
    spirit(put, [-0.06, 0.07, 0.25], '#7fc8c0');
    spirit(put, [0.005, 0.085, 0.17], '#9ab4f0');
    spirit(put, [0.062, 0.07, 0.265], '#86d8b0');
    // The bride and two tombstones ride behind the house.
    person(put, [0.03, 0.07, -0.29], { coat: BONE, gown: BONE, hair: '#ffffff', skin: '#cfe0f0' });
    put(new ConeGeometry(0.035, 0.12, 8, 1, true), '#dfe4ff', [0.03, 0.21, -0.305]);
    bulb([0.03, 0.23, -0.3], '#cfe0ff', 1);
    for (const [x, high] of [
        [-0.09, 0.1],
        [-0.03, 0.07],
    ] as const) {
        put(new BoxGeometry(0.042, high, 0.016), STONE, [x, 0.07 + high / 2, -0.29]);
        put(new CylinderGeometry(0.021, 0.021, 0.016, 8), STONE, [x, 0.07 + high, -0.29], (top) => {
            top.rotation.x = Math.PI / 2;
        });
    }
}

// A long cape that falls from the shoulders to the ground.
function capedDancer(put: Put): void {
    person(put, [0, 0, 0], { coat: '#d8481f', legs: BLACK, hat: { colour: BLACK, tall: 0.05 } });
    put(
        new CylinderGeometry(0.032, 0.075, 0.15, 7, 1, true, Math.PI / 2, Math.PI),
        '#b02a20',
        [0, 0.09, -0.012],
    );
    put(
        new CylinderGeometry(0.03, 0.07, 0.146, 7, 1, true, Math.PI / 2, Math.PI),
        BLACK,
        [0, 0.09, -0.008],
    );
}

function vampire(put: Put): void {
    put(new ConeGeometry(0.052, 0.17, 7, 1, true), NIGHT, [0, 0.085, 0]);
    put(new CylinderGeometry(0.024, 0.034, 0.07, 6), '#272650', [0, 0.155, 0]);
    put(new IcosahedronGeometry(0.028, 1), BONE, [0, 0.214, 0.004]);
    put(new IcosahedronGeometry(0.028, 0), BLACK, [0, 0.224, -0.012]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.009, 0.006, 0.006), '#ff3a1a', [side * 0.01, 0.219, 0.031]);
        // The cloak is spread wide, and its collar stands up behind the head.
        addTimber(put, NIGHT, [side * 0.015, 0.175, -0.01], [side * 0.072, 0.2, -0.01], 0.012);
        put(new ConeGeometry(0.036, 0.12, 3), NIGHT, [side * 0.042, 0.13, -0.014], (fold) => {
            fold.rotation.z = Math.PI + side * 0.35;
            fold.scale.z = 0.3;
        });
        put(new ConeGeometry(0.022, 0.078, 3), '#a0182a', [side * 0.03, 0.22, -0.02], (tip) => {
            tip.rotation.z = -side * 0.55;
            tip.scale.z = 0.3;
        });
    }
}

function gownGhost(put: Put): void {
    const [gown, lace] = ['#c8d0f0', '#e6c8ee'];
    put(new ConeGeometry(0.082, 0.13, 10, 1, true), gown, [0, 0.065, 0]);
    put(new ConeGeometry(0.062, 0.072, 10, 1, true), lace, [0, 0.107, 0]);
    put(new CylinderGeometry(0.02, 0.024, 0.065, 6), gown, [0, 0.155, 0]);
    put(new IcosahedronGeometry(0.025, 1), '#dfe6ff', [0, 0.208, 0]);
    put(new IcosahedronGeometry(0.03, 0), '#b8b4e8', [0, 0.222, -0.012]);
    for (const side of [-1, 1])
        addTimber(put, lace, [side * 0.02, 0.175, 0], [side * 0.075, 0.2, 0.012], 0.009);
}

function tailcoatGhost(put: Put): void {
    const coat = '#8f9ce0';
    person(put, [0, 0, 0], { coat, legs: '#b4bcec', skin: '#dfe6ff', hair: '#e4ecff' });
    for (const side of [-1, 1])
        put(new BoxGeometry(0.018, 0.075, 0.006), coat, [side * 0.013, 0.07, -0.028], (tail) => {
            tail.rotation.set(0.35, 0, side * 0.12);
        });
    put(new BoxGeometry(0.014, 0.05, 0.006), BONE, [0, 0.13, 0.029]);
}

// A masked figure on long stilts, in black rags streaked with glowing strips.
function stiltWalker(put: Put): void {
    for (const side of [-1, 1]) {
        put(new CylinderGeometry(0.012, 0.022, 0.2, 5), BLACK, [side * 0.028, 0.1, 0]);
        addTimber(put, BLACK, [side * 0.022, 0.31, 0], [side * 0.078, 0.29, 0.012], 0.012);
    }
    put(new CylinderGeometry(0.03, 0.055, 0.16, 7, 1, true), BLACK, [0, 0.255, 0]);
    put(new IcosahedronGeometry(0.03, 1), '#221c30', [0, 0.36, 0]);
    put(new BoxGeometry(0.03, 0.026, 0.008), '#c9a6ff', [0, 0.356, 0.029]);
    around(5, (angle, i) => {
        const glow = ['#6aff4a', '#c060ff', '#ff5ac0'][i % 3] ?? '#6aff4a';
        put(
            new ConeGeometry(0.013, 0.055, 4),
            BLACK,
            [Math.sin(angle) * 0.035, 0.4, Math.cos(angle) * 0.02],
            (tuft) => {
                tuft.rotation.z = -Math.sin(angle) * 0.6;
            },
        );
        addTimber(
            put,
            glow,
            [Math.sin(angle) * 0.032, 0.33, Math.cos(angle) * 0.034],
            [Math.sin(angle) * 0.064, 0.13 + (i % 2) * 0.05, Math.cos(angle) * 0.06],
            0.006,
        );
    });
}

// The order of this parade, as it was reported.
export const FRIGHTFUL: readonly Unit[] = [
    { float: headlessHorseman, long: 0.3 },
    { walk: [capedDancer], rows: 4 },
    { float: marquee, long: 0.39 },
    { float: mayorsCar, long: 0.42 },
    { walk: [vampire], rows: 3 },
    { float: scarecrowStair, long: 0.94 },
    { walk: [gownGhost, tailcoatGhost], rows: 4 },
    { float: mansion, long: 0.67 },
    { walk: [stiltWalker], rows: 3 },
    { float: swampConjurer, long: 0.78 },
    { float: seaWitch, long: 0.26 },
    { float: redIron, long: 0.72 },
    { float: dragonCauldron, long: 1.05 },
];
