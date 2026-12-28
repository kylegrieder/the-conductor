import {
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    IcosahedronGeometry,
    OctahedronGeometry,
    Shape,
} from 'three';

import { GOLD, type Decor } from '../decor/kit';
import { person } from '../parade-figures';
import { around, type Put } from '../pieces';
import { addTimber, alongLine, type Line, type Point } from '../timber';
import { base } from './kit';

type Outline = readonly (readonly [across: number, up: number])[];

const [WHITE, SNOW, STONE, BRONZE] = ['#f6f3ee', '#eef4f8', '#8e8c86', '#8a6a2a'];

function extruded(outline: Outline, depth: number): ExtrudeGeometry {
    const shape = new Shape();
    outline.forEach(([a, b], i) => (i ? shape.lineTo(a, b) : shape.moveTo(a, b)));
    const slab = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    slab.translate(0, 0, -depth / 2);
    return slab;
}

// A flat shape that faces forwards, drawn across and up.
export function plate(put: Put, colour: string, outline: Outline, depth: number, at: Point): void {
    put(extruded(outline, depth), colour, at);
}

// A flat shape seen from the side, drawn along the float and up.
export function profile(put: Put, colour: string, outline: Outline, wide: number, x = 0): void {
    put(extruded(outline, wide).rotateY(-Math.PI / 2), colour, [x, 0, 0]);
}

export function rope(put: Put, colour: string, line: Line, thick: number): void {
    alongLine(line, (from, to) => addTimber(put, colour, from, to, thick));
}

// Paints a shape from its bottom to its top through several colours, for pearly and icy surfaces.
export function shaded(geometry: BufferGeometry, colours: readonly string[]): BufferGeometry {
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox ?? {
        min: { y: 0 },
        max: { y: 1 },
    };
    const stops = colours.map((colour) => new Color(colour));
    const position = geometry.getAttribute('position');
    const painted = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
        const share = (position.getY(i) - min.y) / (max.y - min.y || 1);
        const swirl = Math.atan2(position.getX(i), position.getZ(i)) * 0.07;
        const at = Math.min(Math.max(share + swirl, 0), 0.999) * (stops.length - 1);
        const low = stops[Math.floor(at)] ?? new Color(WHITE);
        const colour = low.clone().lerp(stops[Math.floor(at) + 1] ?? low, at % 1);
        painted.set([colour.r, colour.g, colour.b], i * 3);
    }
    return geometry.setAttribute('color', new BufferAttribute(painted, 3));
}

export function blooms(put: Put, at: readonly Point[], colours: readonly string[], size = 0.02) {
    at.forEach((point, i) => {
        const colour = colours[i % colours.length] ?? WHITE;
        put(new OctahedronGeometry(size), colour, point, (flower) => {
            flower.rotation.set(i, i * 2, 0);
        });
    });
}

function iceCrystals(put: Put): void {
    // across, along, height, thickness
    const spikes = [
        [-0.12, 0.02, 0.27, 0.035],
        [-0.04, 0.05, 0.24, 0.035],
        [0.05, 0.04, 0.26, 0.04],
        [0.125, 0.0, 0.31, 0.035],
        [-0.135, -0.09, 0.38, 0.035],
        [0.135, -0.11, 0.42, 0.038],
        [-0.13, -0.2, 0.47, 0.04],
        [0.13, -0.23, 0.4, 0.038],
        [-0.12, -0.32, 0.36, 0.04],
        [0.12, -0.35, 0.3, 0.04],
        [0, -0.45, 0.34, 0.045],
    ] as const;
    spikes.forEach(([x, z, high, thick], i) => {
        const shaft = new CylinderGeometry(thick * 0.75, thick, high, 6);
        shaft.translate(0, high / 2, 0);
        const tip = new ConeGeometry(thick * 0.75, high * 0.25, 6, 1, true);
        tip.translate(0, high * 1.125, 0);
        for (const part of [shaft, tip])
            put(
                shaded(part, ['#1d5fae', '#2e8fd0', '#8fd0ee']),
                'painted',
                [x, 0.05, z],
                (crystal) => {
                    crystal.rotation.set(((i % 3) - 1) * 0.08, i, -x * 0.5);
                },
            );
    });
}

function snowMountain(put: Put, bulb: Decor['bulb']): void {
    const slope = [
        [0.06, 0.05],
        [-0.1, 0.33],
        [-0.27, 0.45],
        [-0.38, 0.68],
        [-0.45, 0.68],
        [-0.45, 0.05],
    ] as const;
    profile(put, SNOW, slope, 0.14);
    for (const [x, y, size] of [
        [-0.05, 0.18, 0.11],
        [0.05, 0.34, 0.1],
        [-0.02, 0.52, 0.085],
    ] as const)
        put(new IcosahedronGeometry(size, 0), '#5b6478', [x, y, -0.41], (rock) => {
            rock.scale.z = 0.7;
        });
    for (const side of [-1, 1])
        [
            [-0.18, 0.33, 0.06],
            [-0.27, 0.43, 0.065],
            [-0.34, 0.56, 0.06],
            [-0.41, 0.67, 0.055],
            [-0.42, 0.45, 0.08],
        ].forEach(([z = 0, y = 0, size = 0.05], i) => {
            const rock = new IcosahedronGeometry(size, 0).scale(0.8, 1.35, 1);
            put(rock, i % 2 ? '#5b6478' : '#727c92', [side * 0.095, y, z], (piece) => {
                piece.rotation.set(i, side * i, 0);
            });
        });
    around(6, (angle, i) => {
        const tip: Point = [Math.sin(angle) * 0.14, 0.79 + Math.cos(angle) * 0.14, -0.37];
        rope(put, '#56b4ea', [[0, 0.79, -0.37], tip], 0.022);
        put(new OctahedronGeometry(0.028), '#bfe6fa', tip);
        const barb: Point = [Math.sin(angle) * 0.085, 0.79 + Math.cos(angle) * 0.085, -0.355];
        put(new OctahedronGeometry(0.026), '#2e8fd0', barb);
        if (i % 2 === 0) bulb(tip, '#bfe0ff', 1.6);
    });
    put(new OctahedronGeometry(0.045), WHITE, [0, 0.79, -0.36]);
    bulb([0, 0.79, -0.33], '#ffffff', 2);
}

// The water horse that rises ahead of the float.
function waterHorse(put: Put): void {
    const neck = [
        [0.3, 0.06],
        [0.43, 0.06],
        [0.42, 0.18],
        [0.4, 0.25],
        [0.495, 0.21],
        [0.495, 0.265],
        [0.43, 0.34],
        [0.385, 0.385],
        [0.35, 0.32],
        [0.3, 0.2],
    ] as const;
    profile(put, '#7fc4e8', neck, 0.055);
    for (const side of [-1, 1])
        put(new ConeGeometry(0.014, 0.05, 5), '#bfe6fa', [side * 0.022, 0.39, 0.39]);
    for (let i = 0; i < 6; i++) {
        const mane = new ConeGeometry(0.022, 0.11, 4);
        put(mane, i % 2 ? '#dff3fc' : '#a8dbf2', [0, 0.35 - i * 0.045, 0.34 - i * 0.012], (m) => {
            m.rotation.x = -1.2;
        });
    }
    for (const side of [-1, 1])
        for (const z of [0.3, 0.43])
            put(new ConeGeometry(0.04, 0.09, 6), '#dff3fc', [side * 0.06, 0.1, z]);
}

function frozenIceMountain({ put, bulb }: Decor): void {
    base(put, 0.98, 0.34, 0.05, '#4a5368', '#bfe0ee');
    iceCrystals(put);
    snowMountain(put, bulb);
    waterHorse(put);
    for (const side of [-1, 1])
        for (const [z, high] of [
            [0.22, 0.34],
            [0.1, 0.26],
        ] as const) {
            const x = side * 0.13;
            put(new CylinderGeometry(0.009, 0.013, high, 5), WHITE, [x, 0.06 + high / 2, z]);
            for (let i = 0; i < 4; i++)
                put(new IcosahedronGeometry(0.036, 0), i % 2 ? '#e08a1e' : '#b8431f', [
                    x + ((i % 3) - 1) * 0.015,
                    0.05 + high - (i % 2) * 0.03,
                    z + (i - 1.5) * 0.022,
                ]);
        }
    put(new CylinderGeometry(0.05, 0.06, 0.3, 6), '#8fd0ee', [0, 0.2, -0.08]);
    person(put, [0, 0.35, -0.08], { coat: WHITE, gown: WHITE, hair: '#efe0a8', size: 1.15 });
    person(put, [0.06, 0.06, 0.21], { coat: '#5a2a5e', gown: '#3b2a5a', hair: '#a8502a' });
    person(put, [-0.06, 0.06, 0.14], { coat: '#7a5a3c', hair: '#d9b46a' });
    for (const [y, size] of [
        [0.085, 0.03],
        [0.128, 0.022],
        [0.163, 0.018],
    ] as const)
        put(new IcosahedronGeometry(size, 0), SNOW, [-0.04, y, 0.27]);
    put(new BoxGeometry(0.06, 0.055, 0.09), '#8a5a34', [0.11, 0.13, 0.0]);
}

function butterfly(put: Put, [x, y, z]: Point): void {
    for (const side of [-1, 1]) {
        const upper = [
            [0, 0],
            [side * 0.06, 0.17],
            [side * 0.16, 0.19],
            [side * 0.17, 0.08],
            [side * 0.1, 0],
        ] as const;
        const lower = [
            [0, 0],
            [side * 0.11, -0.01],
            [side * 0.12, -0.1],
            [side * 0.05, -0.12],
        ] as const;
        plate(put, '#f2b21c', upper, 0.022, [x, y, z]);
        plate(put, '#ee7d20', lower, 0.022, [x, y, z]);
        put(new OctahedronGeometry(0.036), '#fff0b0', [x + side * 0.11, y + 0.11, z + 0.012]);
    }
    put(new BoxGeometry(0.022, 0.19, 0.03), '#4a2a1a', [x, y + 0.02, z]);
}

// A bed of bright flowers round the family's candle, with a golden butterfly behind it.
function encantoCandle({ put, bulb, random }: Decor): void {
    base(put, 0.56, 0.32, 0.06, '#1f8a6a', '#e86a8a');
    put(new CylinderGeometry(0.11, 0.14, 0.09, 10), '#c43b7c', [0, 0.12, -0.07]);
    put(new CylinderGeometry(0.045, 0.05, 0.24, 10), '#f3e3b8', [0, 0.28, -0.04]);
    put(new CylinderGeometry(0.056, 0.056, 0.018, 10), GOLD, [0, 0.39, -0.04]);
    put(new ConeGeometry(0.03, 0.09, 7), '#ffb21c', [0, 0.45, -0.04]);
    bulb([0, 0.45, 0], '#ffc040', 2.6);
    butterfly(put, [0, 0.52, -0.14]);
    put(new CylinderGeometry(0.01, 0.012, 0.4, 5), '#3f7a35', [0, 0.32, -0.15]);
    const bed: Point[] = [];
    for (let i = 0; i < 46; i++) {
        const side = i % 2 ? 1 : -1;
        const z = -0.26 + (i / 46) * 0.52;
        bed.push([side * (0.09 + random() * 0.05), 0.09 + random() * 0.05, z]);
    }
    blooms(put, bed, ['#f0508a', '#ffd23a', '#8a4ac0', '#ff7a2a'], 0.034);
    for (const side of [-1, 1]) bulb([side * 0.14, 0.14, 0.24], '#ff9ac0', 1.3);
    bulb([0, 0.63, -0.11], '#ffe080', 1.5);
    person(put, [-0.04, 0.08, 0.17], { coat: WHITE, gown: '#2a8a9a', hair: '#2a1a12' });
    person(put, [0.07, 0.08, 0.11], { coat: '#c97ad0', gown: '#c97ad0', hair: '#2a1a12' });
}

function coachRibs(put: Put, radius: number, middle: number, z: number): void {
    around(9, (angle) => {
        const rib: Point[] = [];
        for (let i = 0; i <= 8; i++) {
            const t = 0.2 + (i / 8) * (Math.PI - 0.34);
            const out = Math.sin(t) ** 0.62 * radius;
            rib.push([
                Math.sin(angle + 0.35) * out,
                middle - Math.cos(t) * radius * 0.98,
                z + Math.cos(angle + 0.35) * out,
            ]);
        }
        rope(put, '#d9a93c', rib, 0.015);
        const curl: Point[] = [];
        for (let i = 0; i <= 6; i++) {
            const turn = (i / 6) * Math.PI * 1.7;
            const at = angle + 0.35 + 0.33 + Math.sin(turn) * 0.24 * (1 - i / 10.5);
            const up = middle - 0.03 + Math.cos(turn) * 0.065 * (1 - i / 10.5);
            curl.push([Math.sin(at) * radius * 0.99, up, z + Math.cos(at) * radius * 0.99]);
        }
        rope(put, '#c99b3f', curl, 0.008);
    });
    // The orange lining, seen through the far side of the gilding.
    for (const angle of [2.5, Math.PI, 3.78]) {
        const lining = [0.3, 0.8, 1.4, 2, 2.6].map((t): Point => {
            const out = Math.sin(t) ** 0.62 * radius * 0.93;
            const up = middle - Math.cos(t) * radius * 0.94;
            return [Math.sin(angle) * out, up, z + Math.cos(angle) * out];
        });
        rope(put, '#e07a22', lining, 0.04);
    }
}

function vines(put: Put): void {
    for (const side of [-1, 1])
        for (const [z, y, size] of [
            [0.19, 0.19, 0.085],
            [-0.02, 0.23, 0.07],
            [-0.19, 0.18, 0.08],
        ] as const) {
            const curl: Point[] = [];
            for (let i = 0; i <= 14; i++) {
                const turn = (i / 14) * Math.PI * 2.8;
                const out = size * (1 - i / 19);
                curl.push([
                    side * 0.175,
                    y - Math.cos(turn) * out,
                    z + side * Math.sin(turn) * out,
                ]);
            }
            rope(put, '#7e8f3a', curl, 0.017);
            put(new OctahedronGeometry(0.035).scale(0.25, 1, 1.5), '#9aab46', [
                side * 0.17,
                y + size * 0.7,
                z - 0.04,
            ]);
        }
    const front: Point[] = [
        [-0.15, 0.07, 0.25],
        [-0.06, 0.2, 0.28],
        [0.02, 0.1, 0.29],
        [0.11, 0.22, 0.27],
        [0.15, 0.32, 0.2],
    ];
    rope(put, '#8a9c3c', front, 0.018);
}

// An openwork golden pumpkin on an eight-sided base, wound about with green vines.
function cinderellaCoach({ put, bulb }: Decor): void {
    const eight = (top: number, bottom: number, high: number, colour: string, y: number) => {
        const tier = new CylinderGeometry(top, bottom, high, 8).rotateY(Math.PI / 8);
        put(tier.scale(1, 1, 1.5), colour, [0, y, 0]);
    };
    eight(0.172, 0.18, 0.025, GOLD, 0.025);
    eight(0.165, 0.17, 0.1, '#b9475a', 0.087);
    eight(0.178, 0.17, 0.022, GOLD, 0.148);
    eight(0.125, 0.14, 0.055, '#f0e2c0', 0.186);
    eight(0.14, 0.13, 0.018, GOLD, 0.222);
    put(new CylinderGeometry(0.11, 0.07, 0.05, 10), '#e07a22', [0, 0.255, 0]);
    coachRibs(put, 0.175, 0.44, 0);
    put(new CylinderGeometry(0.04, 0.075, 0.035, 9), GOLD, [0, 0.62, 0]);
    put(new CylinderGeometry(0.012, 0.022, 0.08, 6), GOLD, [0, 0.665, 0]);
    for (const side of [-1, 1]) {
        put(new OctahedronGeometry(0.06).scale(1.6, 0.25, 0.7), '#8fa040', [side * 0.08, 0.65, 0]);
        put(new OctahedronGeometry(0.024), '#ffd98a', [side * 0.12, 0.17, 0.2]);
        bulb([side * 0.12, 0.17, 0.215], '#ffd27a', 1.4);
        bulb([side * 0.16, 0.17, -0.1], '#ffd27a', 1.4);
    }
    bulb([0, 0.58, 0], '#ffb050', 1.8);
    vines(put);
    person(put, [0, 0.27, 0.02], { coat: '#a9cbea', gown: '#a9cbea', hair: '#e8c860', size: 1.2 });
    put(new ConeGeometry(0.085, 0.13, 10), '#a9cbea', [0, 0.335, 0.02]);
}

function ruins(put: Put): void {
    const columns = [
        [-0.12, -0.06],
        [0.12, -0.06],
        [-0.12, -0.25],
        [0.12, -0.25],
    ] as const;
    for (const [x, z] of columns) {
        put(new BoxGeometry(0.05, 0.05, 0.05), STONE, [x, 0.21, z]);
        put(new CylinderGeometry(0.017, 0.019, 0.42, 7), '#a4a29b', [x, 0.42, z]);
        put(new BoxGeometry(0.052, 0.035, 0.052), STONE, [x, 0.645, z]);
        put(new BoxGeometry(0.056, 0.012, 0.056), SNOW, [x, 0.668, z]);
    }
    const arch = (from: Point, to: Point) => {
        const at = (share: number, up: number): Point => [
            from[0] + (to[0] - from[0]) * share,
            0.65 + up,
            from[2] + (to[2] - from[2]) * share,
        ];
        const line = [at(0, 0), at(0.18, 0.1), at(0.5, 0.17), at(0.82, 0.1), at(1, 0)];
        rope(put, '#9a988f', line, 0.028);
    };
    arch([-0.12, 0, -0.06], [0.12, 0, -0.06]);
    arch([-0.12, 0, -0.25], [0.12, 0, -0.25]);
    for (const x of [-0.12, 0.12]) arch([x, 0, -0.25], [x, 0, -0.06]);
    put(new IcosahedronGeometry(0.026, 0), '#7a5a3c', [0.12, 0.7, -0.06]);
    put(new IcosahedronGeometry(0.019, 0), '#e8dcc0', [0.12, 0.732, -0.055]);
}

function merlin(put: Put): void {
    const blue = '#2b3fbf';
    person(put, [0, 0.14, 0.24], { coat: blue, gown: blue, size: 1.35 });
    put(new ConeGeometry(0.085, 0.16, 9, 1, true), blue, [0, 0.22, 0.24]);
    put(new ConeGeometry(0.03, 0.14, 6), WHITE, [0, 0.34, 0.285], (beard) => {
        beard.rotation.x = Math.PI - 0.15;
    });
    put(new CylinderGeometry(0.055, 0.055, 0.01, 10), blue, [0, 0.44, 0.24]);
    put(new ConeGeometry(0.038, 0.13, 8), blue, [0, 0.51, 0.24]);
}

// Snowy stone steps and the ruins of a chapel, round the sword in its anvil.
function swordInTheStone({ put, bulb }: Decor): void {
    base(put, 0.64, 0.33, 0.05, '#6f6d68', STONE);
    put(new BoxGeometry(0.29, 0.06, 0.42), STONE, [0, 0.105, -0.09]);
    put(new BoxGeometry(0.3, 0.012, 0.43), SNOW, [0, 0.14, -0.09]);
    put(new BoxGeometry(0.21, 0.04, 0.24), '#a4a29b', [0, 0.165, -0.12]);
    for (let i = 0; i < 3; i++) {
        const z = 0.3 - i * 0.06;
        put(new BoxGeometry(0.19, 0.035, 0.09), STONE, [0, 0.07 + i * 0.03, z]);
        put(new BoxGeometry(0.195, 0.008, 0.03), SNOW, [0, 0.092 + i * 0.03, z + 0.032]);
    }
    put(new CylinderGeometry(0.055, 0.075, 0.11, 8), '#a4a29b', [0, 0.23, 0.04]);
    put(new BoxGeometry(0.12, 0.012, 0.09), SNOW, [0, 0.29, 0.04]);
    put(new BoxGeometry(0.05, 0.035, 0.05), '#33363c', [0, 0.31, 0.04]);
    put(new BoxGeometry(0.12, 0.035, 0.055), '#33363c', [0, 0.345, 0.04]);
    put(new BoxGeometry(0.02, 0.12, 0.008), '#e4ebf0', [0, 0.42, 0.04]);
    put(new BoxGeometry(0.075, 0.015, 0.018), '#e8b830', [0, 0.485, 0.04]);
    put(new CylinderGeometry(0.008, 0.008, 0.05, 6), '#e8b830', [0, 0.515, 0.04]);
    put(new OctahedronGeometry(0.016), '#e8b830', [0, 0.548, 0.04]);
    bulb([0, 0.45, 0.06], '#dfeaff', 2);
    bulb([0, 0.32, 0.29], '#ffc877', 1.2);
    ruins(put);
    person(put, [-0.02, 0.18, -0.07], { coat: '#8a3a2a', legs: '#c99a2e', hair: '#e0b848' });
    merlin(put);
    for (const x of [-0.12, 0.12]) bulb([x, 0.69, -0.06], '#bfd4ff', 1.4);
}

function willow(put: Put): void {
    const trunk: Point[] = [
        [0.02, 0.1, -0.24],
        [-0.02, 0.35, -0.22],
        [0.01, 0.56, -0.17],
    ];
    rope(put, '#6b4a2a', trunk, 0.048);
    put(new IcosahedronGeometry(0.13, 1).scale(1.05, 0.65, 1.25), '#7f9c46', [0, 0.64, -0.16]);
    for (let i = 0; i < 40; i++) {
        const angle = i * 2.39996;
        const out = 0.09 + (i % 3) * 0.028;
        const [x, z] = [Math.sin(angle) * out, -0.16 + Math.cos(angle) * out * 1.3];
        const top = 0.69 - (i % 3) * 0.035;
        const hang: Point[] = [
            [x * 0.8, top, z],
            [x * 1.14, top - 0.08, z],
            [x * 1.18, top - 0.2 - (i % 4) * 0.025, z],
        ];
        rope(put, i % 2 ? '#8fae4e' : '#66843a', hang, 0.013);
    }
}

function loopedRail(put: Put): void {
    for (const side of [-1, 1])
        for (let i = 0; i < 5; i++) {
            const loop: Point[] = [];
            for (let j = 0; j <= 9; j++) {
                const turn = (j / 9) * Math.PI * 2;
                loop.push([
                    side * 0.17,
                    0.14 - Math.cos(turn) * 0.07,
                    -0.26 + i * 0.13 + Math.sin(turn) * 0.055,
                ]);
            }
            rope(put, '#e8cf3a', loop, 0.013);
        }
}

// A mossy bayou mound under a weeping willow, edged with looping yellow ironwork.
function princessAndTheFrog({ put, bulb, random }: Decor): void {
    base(put, 0.68, 0.33, 0.05, '#4a5a2a', '#e8cf3a');
    for (const [y, z, size] of [
        [0.09, 0.0, 0.14],
        [0.12, -0.18, 0.14],
        [0.1, 0.16, 0.11],
    ] as const)
        put(new IcosahedronGeometry(size, 1).scale(1, 0.85, 1.05), '#5e7a35', [0, y, z]);
    const flowers: Point[] = [];
    for (let i = 0; i < 34; i++) {
        const angle = i * 2.39996;
        const z = -0.27 + random() * 0.5;
        flowers.push([Math.sin(angle) * 0.14, 0.09 + Math.abs(Math.cos(angle)) * 0.07, z]);
    }
    blooms(put, flowers, ['#7a55a8', '#f2d63a', '#9a70c8'], 0.027);
    willow(put);
    loopedRail(put);
    const pale = '#edebc8';
    person(put, [-0.035, 0.19, 0.06], { coat: pale, gown: pale, hair: '#1f1612', skin: '#8a5a3a' });
    put(new ConeGeometry(0.075, 0.13, 9), pale, [-0.035, 0.255, 0.06]);
    person(put, [0.055, 0.19, 0.04], { coat: '#2f7a4a', legs: WHITE, hair: '#1f1612' });
    put(new IcosahedronGeometry(0.04, 0).scale(1, 0.7, 1), '#5fbf3a', [0, 0.2, 0.25]);
    for (const side of [-1, 1]) {
        put(new IcosahedronGeometry(0.014, 0), '#f2f26a', [side * 0.022, 0.232, 0.27]);
        bulb([side * 0.14, 0.24, 0.2], '#d6ff70', 1.4);
        bulb([side * 0.12, 0.45, -0.12], '#ffd870', 1.3);
    }
}

function crenels(put: Put, radius: number, y: number, z: number, count: number): void {
    around(count, (angle) => {
        const at: Point = [Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
        put(new BoxGeometry(0.028, 0.035, 0.014), '#e2b93a', at, (merlon) => {
            merlon.rotation.y = angle;
        });
    });
}

function turret(put: Put, [x, y, z]: Point, radius: number, tall: number): void {
    put(new CylinderGeometry(radius * 0.85, radius, tall, 10), '#e2b93a', [x, y + tall / 2, z]);
    const stripe: Point[] = [];
    for (let i = 0; i <= 20; i++) {
        const share = i / 20;
        const angle = share * Math.PI * 6;
        const out = radius * (1 - share * 0.15) + 0.003;
        stripe.push([x + Math.sin(angle) * out, y + share * tall, z + Math.cos(angle) * out]);
    }
    rope(put, BRONZE, stripe, 0.022);
    put(new CylinderGeometry(radius * 1.2, radius * 0.9, 0.03, 10), GOLD, [x, y + tall, z]);
    crenels(put, radius * 1.12, y + tall + 0.03, z, 7);
    put(new CylinderGeometry(radius * 0.6, radius * 0.6, 0.06, 8), BRONZE, [x, y + tall + 0.04, z]);
    const roof = new ConeGeometry(radius * 1.05, 0.13, 8);
    put(roof, '#e2b93a', [x, y + tall + 0.135, z]);
    put(new OctahedronGeometry(0.018), '#fff0b0', [x, y + tall + 0.21, z]);
}

function bell(put: Put, [x, y, z]: Point): void {
    put(new CylinderGeometry(0.018, 0.038, 0.06, 9), '#d9a62c', [x, y, z]);
    put(new CylinderGeometry(0.043, 0.043, 0.01, 9), BRONZE, [x, y - 0.033, z]);
    put(new ConeGeometry(0.016, 0.03, 6), GOLD, [x, y + 0.042, z]);
}

// Golden turrets hung with bells behind a round, crenellated dancing floor.
function sleepingBeautyTurrets({ put, bulb }: Decor): void {
    base(put, 0.76, 0.32, 0.07, '#8a6a2a', '#e2b93a');
    put(new CylinderGeometry(0.15, 0.16, 0.05, 14), GOLD, [0, 0.11, 0.17]);
    put(new CylinderGeometry(0.115, 0.125, 0.12, 14), '#e2b93a', [0, 0.19, 0.2]);
    crenels(put, 0.115, 0.265, 0.2, 10);
    turret(put, [0, 0.08, -0.14], 0.072, 0.63);
    for (const side of [-1, 1]) {
        turret(put, [side * 0.12, 0.08, -0.28], 0.042, 0.36);
        bell(put, [side * 0.13, 0.55, -0.07]);
        rope(
            put,
            BRONZE,
            [
                [side * 0.04, 0.62, -0.12],
                [side * 0.13, 0.62, -0.07],
                [side * 0.13, 0.57, -0.07],
            ],
            0.012,
        );
        bulb([side * 0.14, 0.14, 0.34], '#ffd890', 1.4);
        bulb([side * 0.12, 0.5, -0.28], '#ffd890', 1.4);
    }
    bulb([0, 0.93, -0.14], '#fff0c0', 2.2);
    const aurora = { coat: '#6a73c0', gown: '#b03c8c', hair: '#e8c860', size: 1.15 };
    person(put, [-0.028, 0.25, 0.2], aurora);
    put(new ConeGeometry(0.075, 0.14, 10), '#b03c8c', [-0.028, 0.32, 0.2]);
    person(put, [0.045, 0.25, 0.2], {
        coat: '#2a2a44',
        legs: '#1a1a26',
        hair: '#4a2a18',
        size: 1.2,
    });
    put(new BoxGeometry(0.055, 0.14, 0.012), '#a0243c', [0.05, 0.38, 0.165]);
    [
        ['#c8323a', -0.1, 0.02],
        ['#3a9a4a', 0.1, 0.02],
        ['#3a7ad0', 0, 0.01],
    ].forEach(([colour, x, z]) => {
        const coat = String(colour);
        const hat = { colour: coat, tall: 0.055, pointed: true } as const;
        person(put, [Number(x), 0.13, Number(z)], { coat, gown: coat, hat, size: 0.85 });
    });
}

export {
    cinderellaCoach,
    encantoCandle,
    frozenIceMountain,
    princessAndTheFrog,
    sleepingBeautyTurrets,
    swordInTheStone,
};
