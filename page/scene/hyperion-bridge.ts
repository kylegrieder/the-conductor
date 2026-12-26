import { BoxGeometry, CircleGeometry, ConeGeometry } from 'three';

import type { Flat } from '../map/types';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { band } from './shapes';

// The Glendale-Hyperion Bridge, which carries the monorail's beam over Buena Vista Street.
export const HYPERION = {
    // The middle of the monorail's beam as it crosses the street.
    z: 9.67,
    half: 0.31,
    west: -1.21,
    east: 1.94,
    // The two sides of the arch.
    opening: [-0.35, 1],
    spring: 0.48,
    crown: 0.79,
    deck: 1.02,
    top: 1.24,
} as const;

const [CREAM, PALE, SHADE] = ['#dcc9a0', '#e8dabb', '#c4ae84'];
const [LAMP, TILE] = ['#f3e6b8', '#8f3a32'];
const PIER = 0.16;
const STEPS = 18;

// Half of a broad, flat ellipse.
function archHeight(x: number): number {
    const [from, to] = HYPERION.opening;
    const share = (x - (from + to) / 2) / ((to - from) / 2);
    return (
        HYPERION.spring +
        (HYPERION.crown - HYPERION.spring) * Math.sqrt(Math.max(0, 1 - Math.abs(share) ** 2.4))
    );
}

function addArch(put: Put): void {
    const { opening, half, deck, spring } = HYPERION;
    const [from, to] = opening;
    const xs = Array.from({ length: STEPS + 1 }, (_, i) => {
        // Closer together near the piers, where the curve is steepest
        const share = (1 - Math.cos((i / STEPS) * Math.PI)) / 2;
        return from + (to - from) * share;
    });
    const line = (z: number, lift = 0) => xs.map((x) => [x, archHeight(x) + lift, z]);
    const level = (z: number) => xs.map((x) => [x, deck, z]);
    for (const side of [-1, 1]) {
        put(band(line(side * half), level(side * half)), CREAM, [0, 0, 0]);
        // A raised band that follows the curve of the arch
        const face = side * (half + 0.02);
        put(band(line(face), line(face, 0.06)), PALE, [0, 0, 0]);
        put(band(line(side * half), line(face)), SHADE, [0, 0, 0]);
        put(band(line(face, 0.06), line(side * half, 0.06)), PALE, [0, 0, 0]);
    }
    put(band(line(-half), line(half)), SHADE, [0, 0, 0]);
    // The feet of the arch
    for (const x of [from - PIER / 2, to + PIER / 2]) {
        put(new BoxGeometry(PIER, deck, half * 2), CREAM, [x, deck / 2, 0]);
        put(new BoxGeometry(PIER + 0.05, 0.05, half * 2 + 0.05), SHADE, [x, spring - 0.03, 0]);
        put(new BoxGeometry(PIER + 0.03, 0.08, half * 2 + 0.03), SHADE, [x, 0.04, 0]);
    }
}

// The ends, which stand on the roofs on either side of the street.
function addEnds(put: Put): void {
    const { west, east, opening, half, deck } = HYPERION;
    const [from, to] = opening;
    const foot = 0.7;
    for (const [a, b] of [
        [west, from - PIER],
        [to + PIER, east],
    ] as const) {
        const [middle, wide] = [(a + b) / 2, b - a];
        const size = [wide, deck - foot, half * 2] as const;
        put(new BoxGeometry(...size), CREAM, [middle, (deck + foot) / 2, 0]);
        put(new BoxGeometry(wide, 0.02, half * 2 - 0.1), TILE, [middle, deck + 0.012, 0]);
    }
    put(new BoxGeometry(to - from + PIER * 2, 0.02, half * 2 - 0.1), PALE, [
        (from + to) / 2,
        deck + 0.012,
        0,
    ]);
}

// Solid parapets with sunk panels, a cornice below and a coping above.
function addParapets(put: Put): void {
    const { west, east, half, deck, top } = HYPERION;
    const [middle, length] = [(west + east) / 2, east - west];
    for (const side of [-1, 1]) {
        const z = side * (half - 0.02);
        put(new BoxGeometry(length, top - deck, 0.04), CREAM, [middle, (top + deck) / 2, z]);
        put(new BoxGeometry(length, 0.035, 0.075), PALE, [middle, top, z]);
        put(new BoxGeometry(length, 0.04, 0.09), PALE, [middle, deck + 0.005, z]);
        const panels = 12;
        for (let i = 0; i < panels; i++) {
            const x = west + ((i + 0.5) / panels) * length;
            const at = [x, (top + deck) / 2 + 0.004, side * (half + 0.002)] as const;
            put(new BoxGeometry((length / panels) * 0.72, 0.1, 0.012), SHADE, at);
        }
    }
}

// Pylons with square lanterns at the four corners of the arch.
function addPylons(put: Put): void {
    const { opening, half, top } = HYPERION;
    const [from, to] = opening;
    const high = top + 0.12;
    for (const x of [from - PIER / 2, to + PIER / 2]) {
        for (const side of [-1, 1]) {
            const z = side * (half + 0.01);
            put(new BoxGeometry(PIER, high, 0.09), CREAM, [x, high / 2, z]);
            put(new BoxGeometry(0.06, high * 0.7, 0.012), SHADE, [x, high * 0.52, z + side * 0.05]);
            put(new BoxGeometry(PIER + 0.05, 0.04, 0.13), PALE, [x, high, z]);
            put(new BoxGeometry(0.1, 0.09, 0.09), PALE, [x, high + 0.06, z]);
            put(new BoxGeometry(0.07, 0.11, 0.07), LAMP, [x, high + 0.15, z]);
            put(new ConeGeometry(0.075, 0.06, 4).rotateY(Math.PI / 4), SHADE, [x, high + 0.235, z]);
        }
    }
}

// Half-round fans of red, white and blue cloth below the parapet.
function addBunting(put: Put): void {
    const { opening, half, deck } = HYPERION;
    const [from, to] = opening;
    const fans = 4;
    for (let i = 0; i < fans; i++) {
        const x = from + ((i + 0.5) / fans) * (to - from);
        for (const side of [-1, 1]) {
            ['#b8322c', '#f2efe6', '#2f4f86'].forEach((colour, ring) => {
                const radius = 0.1 - ring * 0.032;
                const fan = new CircleGeometry(radius, 8, Math.PI, Math.PI);
                put(fan, colour, [x, deck - 0.02, side * (half + 0.022 + ring * 0.003)]);
            });
        }
    }
}

export function addHyperionBridge(pieces: Pieces): void {
    const put = pieces.group(0, HYPERION.z);
    addArch(put);
    addEnds(put);
    addParapets(put);
    addPylons(put);
    addBunting(put);
}

const box = (x0: number, x1: number, half: number): Flat =>
    placed({ x: 0, z: HYPERION.z, turn: 0 }, [
        [x0, -half],
        [x1, -half],
        [x1, half],
        [x0, half],
    ]);

export const hyperionFootprints = (): readonly Flat[] => {
    const { opening, half } = HYPERION;
    const wide = half + 0.075;
    return [
        box(opening[0] - PIER - 0.03, opening[0] + 0.03, wide),
        box(opening[1] - 0.03, opening[1] + PIER + 0.03, wide),
    ];
};
export const hyperionRoofs = (): readonly Flat[] => [
    box(HYPERION.west, HYPERION.east, HYPERION.half + 0.05),
];
