import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import { WALL } from '../scene/architecture';
import { addLetter, addWords } from '../scene/block-letters';
import { addBox, addPipe } from '../scene/boxes';
import { around, type Pieces, type Put } from '../scene/pieces';
import { band } from '../scene/shapes';
import { addTimber } from '../scene/timber';
import { GATES, LETTERS, MIRRORS, MURALS, TOWER } from './solid';

const ORANGE = '#b93a2e';
// The monorail still crosses here, over what was then a small Golden Gate Bridge.
export const BRIDGE = { z: 9.72, towers: [-2.5, 2.5], height: 2.3, ends: [-6.4, 6.4] } as const;

// Letters taller than a guest, which stood on the Esplanade before the gates until 2011.
function addCaliforniaLetters(pieces: Pieces): void {
    const colour = '#c09a48';
    [...'CALIFORNIA'].forEach((letter, i) => {
        const put = pieces.group(LETTERS.at(i), LETTERS.z, 1, { turn: Math.PI });
        addLetter(put, letter, 0, { colour, height: 0.42, thick: 0.08, deep: 0.14 });
    });
}

function addGoldenGate(put: Put): void {
    const { z, towers, height, ends } = BRIDGE;
    for (const x of towers) {
        for (const side of [-0.34, 0.34])
            addBox(
                put,
                ORANGE,
                [x - 0.1, x + 0.1],
                [0, height],
                [z + side - 0.07, z + side + 0.07],
            );
        for (const y of [0.55, 1.15, 1.65, height - 0.08])
            addBox(put, ORANGE, [x - 0.08, x + 0.08], [y - 0.06, y + 0.06], [z - 0.34, z + 0.34]);
    }
    const cableAt = (x: number): number => {
        const [west, east] = towers;
        if (x >= west && x <= east) return 0.85 + (height - 0.9) * (x / east) ** 2;
        const beyond = (Math.abs(x) - east) / (ends[1] - east);
        return height - (height - 0.75) * beyond;
    };
    const steps = 32;
    for (const side of [-0.34, 0.34]) {
        for (let i = 0; i < steps; i++) {
            const [from, to] = [i, i + 1].map((n) => ends[0] + ((ends[1] - ends[0]) * n) / steps);
            if (from === undefined || to === undefined) continue;
            const [low, high] = [cableAt(from), cableAt(to)];
            const length = Math.hypot(to - from, high - low);
            put(
                new BoxGeometry(length, 0.035, 0.035),
                ORANGE,
                [(from + to) / 2, (low + high) / 2, z + side],
                (cable) => {
                    cable.rotation.z = Math.atan2(high - low, to - from);
                },
            );
            if (low > 0.85)
                addBox(
                    put,
                    ORANGE,
                    [from - 0.006, from + 0.006],
                    [0.72, low],
                    [z + side - 0.006, z + side + 0.006],
                );
        }
        addBox(put, ORANGE, ends, [0.62, 0.72], [z + side - 0.04, z + side + 0.04]);
    }
}

// The ridge of each tiled mountain range, from the gates outwards.
const RIDGE = [0.5, 0.78, 1.22, 0.86, 0.98, 1.5, 1.08, 0.8, 1.02, 0.66, 0.42] as const;
const STRATA = [
    '#8fae6b',
    '#d9a05a',
    '#e8cf9a',
    '#c8745c',
    '#9fb7cc',
    '#b99ac0',
    '#efe3cf',
] as const;

// Tiled pictures of the state's mountains and shore, on both sides of the gates.
function addMurals(put: Put): void {
    for (const side of [-1, 1]) {
        const wide = side > 0 ? MURALS.east : MURALS.west;
        const ridge = side > 0 ? RIDGE : RIDGE.slice(0, 5);
        const across = (from: number, to: number): [number, number] =>
            side > 0 ? [from, to] : [-to, -from];
        addBox(put, '#d9c7a0', across(2.95, 2.95 + wide), [0, 0.5], [7.24, 8.9]);
        // Each layer rises and falls a little out of step with the one under it
        const line = (share: number, z: number) =>
            ridge.map((high, i): [number, number, number] => {
                const wave = share > 0 && share < 1 ? Math.sin(i * 1.9 + share * 9) * 0.07 : 0;
                return [side * (2.95 + (i / (ridge.length - 1)) * wide), high * (share + wave), z];
            });
        const upright = (low: number, high: number, z: number, colour: string, back = false) => {
            const [under, over] = [line(low, z), line(high, z)];
            put(side > 0 === back ? band(under, over) : band(over, under), colour, [0, 0, 0]);
        };
        STRATA.forEach((colour, i) =>
            upright(i / STRATA.length, (i + 1) / STRATA.length, 7.16, colour),
        );
        upright(0, 1, 7.22, '#b7a583', true);
    }
    // The ticket gates under their pale canopies
    for (const x of GATES) {
        addBox(put, '#8fa7b0', [x - 0.09, x + 0.09], [0, 0.16], [6.8, 7.5]);
        addBox(put, '#efe6cf', [x - 0.42, x + 0.42], [0.44, 0.48], [6.7, 7.6]);
        addBox(put, '#c9b98f', [x - 0.02, x + 0.02], [0, 0.44], [7.1, 7.14]);
    }
}

export const SUN = { x: 0.2, z: 18.6, high: 1.5, radius: 1.12 } as const;

// A golden star in a great burst of wire, over a fountain that fell like a wave.
function addSunIcon(pieces: Pieces): void {
    const { x, z, high, radius } = SUN;
    const put = pieces.group(x, z);
    put(new CylinderGeometry(1.75, 1.8, 0.09, 36), '#a9a79c', [0, 0.045, 0]);
    put(new CylinderGeometry(1.6, 1.6, 0.03, 36), '#4f9fbe', [0, 0.09, 0]);
    // The stone wave behind the water, open to the gates
    put(new CylinderGeometry(1.25, 1.35, 0.5, 24, 1, true, -1.25, 2.5), '#8f9a98', [0, 0.33, 0]);
    put(new CylinderGeometry(1.28, 1.28, 0.44, 24, 1, true, -0.6, 1.2), '#bfe0ea', [0, 0.32, 0.02]);
    for (const side of [-0.35, 0.35])
        addTimber(put, '#9a9d98', [side, 0.1, 0.12], [side * 0.4, high, 0.05], 0.05);
    put(
        new SphereGeometry(0.28, 18, 10).scale(1, 1, 0.45),
        '#e0a52e',
        [0, high, 0],
        undefined,
        WALL.neon,
    );
    around(11, (angle, i) => {
        const long = i % 2 ? 0.3 : 0.24;
        const at = [Math.cos(angle) * 0.34, high + Math.sin(angle) * 0.34, 0] as const;
        put(
            new ConeGeometry(0.09, long, 4).scale(1, 1, 0.5),
            i % 2 ? '#c98324' : '#f0bd48',
            at,
            (ray) => {
                ray.rotation.z = angle - Math.PI / 2;
            },
        );
    });
    for (const ring of [0.58, 0.76, 0.94])
        put(new TorusGeometry(ring, 0.009, 3, 44), '#b9b4a4', [0, high, 0]);
    around(44, (angle, i) => {
        const out = i % 2 ? radius : radius * 0.92;
        const on = (reach: number) =>
            [Math.cos(angle) * reach, high + Math.sin(angle) * reach, 0] as const;
        addTimber(put, '#c8b06a', on(0.5), on(out), 0.012);
    });
}

// Mirrors like white flowers, which turned to throw daylight on the sun.
function addMirrors(pieces: Pieces): void {
    for (const [x, z] of MIRRORS) {
        const put = pieces.group(x, z, 1, { turn: Math.atan2(SUN.x - x, SUN.z - z) });
        put(new CylinderGeometry(0.03, 0.05, 0.95, 8), '#4f8f7a', [0, 0.475, 0]);
        around(6, (angle) =>
            put(new CylinderGeometry(0.06, 0.06, 0.012, 8).rotateX(Math.PI / 2), '#f2f5f4', [
                Math.cos(angle) * 0.09,
                1.02 + Math.sin(angle) * 0.09,
                0.03,
            ]),
        );
    }
}

// Shops round the plaza, one of them inside an old streamliner.
function addPlazaShops(put: Put): void {
    addBox(put, '#c9a56e', [3.3, 4.85], [0, 0.72], [10.7, 14.4], WALL.glass);
    addBox(put, '#a5583c', [3.2, 4.88], [0.72, 0.8], [10.6, 14.5]);
    addBox(put, '#7f9a8a', [-5.75, -3.25], [0, 0.7], [11.2, 14.3], WALL.glass);
    addBox(put, '#5f6f78', [-5.78, -3.2], [0.7, 0.78], [11.1, 14.4]);
    addTrain(put);
}

// The California Zephyr, whose silver cars sold ice cream, bread and toys.
function addTrain(put: Put): void {
    const [x, silver, dark] = [-2.82, '#c3c8cb', '#33414a'] as const;
    addBox(put, '#5b6266', [x - 0.16, x + 0.16], [0.03, 0.1], [11, 14.5]);
    const body = new CylinderGeometry(0.21, 0.21, 3.5, 16).rotateX(Math.PI / 2);
    put(body.scale(1, 0.92, 1), silver, [x, 0.27, 12.75]);
    put(new SphereGeometry(0.21, 16, 8).scale(1, 0.92, 1.9), silver, [x, 0.27, 14.5]);
    addBox(put, dark, [x - 0.213, x + 0.213], [0.26, 0.35], [11.15, 14.35], WALL.glass);
    for (const y of [0.15, 0.19, 0.4])
        addBox(put, '#a8aeb2', [x - 0.205, x + 0.205], [y, y + 0.012], [11, 14.45]);
    const dome = new SphereGeometry(0.15, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).scale(
        1,
        0.85,
        2.4,
    );
    put(dome, '#7fa0a6', [x, 0.44, 13.5]);
}

// A green trellis over the train, and the name of the state on top of it.
function addTrellis(pieces: Pieces, put: Put): void {
    for (const x of [-3.12, -2.55]) {
        const arch = (out: number) =>
            Array.from({ length: 13 }, (_, i): [number, number, number] => {
                const angle = (i / 12) * Math.PI;
                return [
                    x,
                    0.5 + Math.sin(angle) * (0.42 + out),
                    12.75 - Math.cos(angle) * (1.7 + out),
                ];
            });
        const [low, high] = [arch(0), arch(0.09)];
        for (const line of [low, high]) addPipe(put, '#3f7f70', line, 0.014, 4);
        low.forEach((from, i) => {
            const to = high[i];
            const next = high[i + 1];
            if (to) addTimber(put, '#3f7f70', from, to, 0.012);
            if (next) addTimber(put, '#3f7f70', from, next, 0.01);
        });
        for (const z of [11.05, 14.45])
            addBox(put, '#3f7f70', [x - 0.02, x + 0.02], [0, 0.52], [z - 0.02, z + 0.02]);
    }
    addBox(put, '#2f3a40', [-2.56, -2.5], [1, 1.2], [12.1, 13.4]);
    const words = { gap: 0.115, base: 1.04, height: 0.12, colour: '#f7f1de', flat: true } as const;
    addWords(pieces, { x: -2.5, z: 12.75, turn: Math.PI / 2, out: 0.008 }, 'CALIFORNIA', {
        ...words,
        glow: true,
    });
}

// A tower after San Diego's station, where guests read which waits were shortest.
function addTower(pieces: Pieces): void {
    const { x, z, half } = TOWER;
    const put = pieces.group(x, z);
    const [cream, tile] = ['#ecd9a4', '#b5573a'];
    const block = (size: number, low: number, high: number, colour: string = cream) =>
        put(new BoxGeometry(size * 2, high - low, size * 2), colour, [0, (low + high) / 2, 0]);
    block(half, 0, 0.72);
    put(new ConeGeometry(half * 1.1, 0.12, 4).rotateY(Math.PI / 4), tile, [half * 0.55, 0.52, 0]);
    block(half * 1.08, 0.72, 0.76);
    block(half * 0.74, 0.76, 1.18);
    for (const turn of [0, Math.PI / 2])
        put(new BoxGeometry(0.16, 0.24, half * 1.5).rotateY(turn), '#8d7f5f', [0, 0.97, 0]);
    block(half * 0.82, 1.18, 1.22);
    put(
        new SphereGeometry(half * 0.66, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
        '#8f7f6c',
        [0, 1.22, 0],
    );
    put(new CylinderGeometry(0.055, 0.06, 0.16, 8), cream, [0, 1.46, 0]);
    put(new ConeGeometry(0.06, 0.1, 8), cream, [0, 1.59, 0]);
}

export function addEntrance2001(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addCaliforniaLetters(pieces);
    addMurals(put);
    addGoldenGate(put);
    addSunIcon(pieces);
    addMirrors(pieces);
    addPlazaShops(put);
    addTrellis(pieces, put);
    addTower(pieces);
    const shop = { x: 3.3, z: 12.5, turn: -Math.PI / 2, out: 0.02 };
    const neon = { gap: 0.22, base: 0.84, height: 0.22, colour: '#f2b33a', glow: true } as const;
    addWords(pieces, shop, 'GREETINGS', neon);
}
