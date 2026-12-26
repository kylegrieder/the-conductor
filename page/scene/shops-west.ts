import { CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { addBox, addPipe, rectangle, type Span } from './boxes';
import type { Pieces, Put } from './pieces';
import { addParasol } from './pool-deck';
import { band, prism, slopes } from './shapes';

const [PLASTER, WARM, TIMBER, METAL] = ['#efe8da', '#d2b48f', '#8a6242', '#4b5357'];
const [GLASS, ROOF, SAGE, CLAY] = ['#31464d', '#b9b5aa', '#9db09a', '#b5694a'];

interface Shop {
    readonly x: Span;
    readonly z: Span;
    readonly height: number;
    readonly wall: string;
    readonly accent: string;
    // The sides with glass fronts and a shade over them.
    readonly fronts: readonly ('north' | 'south' | 'east' | 'west')[];
}

// The low modern halls at the western end of the shops.
export const SHOPS: readonly Shop[] = [
    {
        ...{ x: [-60.25, -57.72], z: [3.95, 7.95], height: 0.95 },
        ...{ wall: PLASTER, accent: TIMBER, fronts: ['north', 'east'] },
    },
    {
        ...{ x: [-53.75, -51.5], z: [3.55, 5.45], height: 0.8 },
        ...{ wall: SAGE, accent: TIMBER, fronts: ['north', 'west'] },
    },
    {
        ...{ x: [-53.7, -51.47], z: [5.5, 9.35], height: 0.92 },
        ...{ wall: WARM, accent: METAL, fronts: ['west', 'south'] },
    },
    {
        ...{ x: [-51.4, -50.45], z: [6.45, 8.45], height: 0.7 },
        ...{ wall: CLAY, accent: METAL, fronts: ['south'] },
    },
    {
        ...{ x: [-55.35, -52.55], z: [-6.7, -1.3], height: 1.25 },
        ...{ wall: WARM, accent: SAGE, fronts: ['south', 'west'] },
    },
];

function addFront(put: Put, shop: Shop, side: Shop['fronts'][number]): void {
    const [[west, east], [north, south]] = [shop.x, shop.z];
    const flat = side === 'north' || side === 'south';
    const [from, to] = flat ? [west, east] : [north, south];
    const face = { north, south, east, west }[side];
    const out = side === 'south' || side === 'east' ? 1 : -1;
    const across = (near: number, far: number): Span => {
        const [a, b] = [face + near * out, face + far * out];
        return [Math.min(a, b), Math.max(a, b)];
    };
    const box = (colour: string, along: Span, up: Span, deep: Span) =>
        addBox(put, colour, flat ? along : deep, up, flat ? deep : along);
    box(GLASS, [from + 0.15, to - 0.15], [0.03, 0.42], across(0, 0.015));
    const panes = Math.round((to - from) / 0.42);
    for (let i = 1; i < panes; i++) {
        const at = from + 0.15 + (i / panes) * (to - from - 0.3);
        box(shop.accent, [at - 0.012, at + 0.012], [0, 0.44], across(-0.01, 0.03));
    }
    box(shop.accent, [from + 0.08, to - 0.08], [0.45, 0.49], across(-0.02, 0.32));
    for (const at of [from + 0.14, to - 0.14]) {
        box(shop.accent, [at - 0.014, at + 0.014], [0, 0.46], across(0.26, 0.29));
    }
}

function addShop(put: Put, shop: Shop): void {
    const { x, z, height, wall, accent, fronts } = shop;
    addBox(put, wall, x, [0, height], z);
    const inset = ([from, to]: Span, by: number): Span => [from + by, to - by];
    addBox(put, accent, inset(x, -0.04), [height - 0.03, height + 0.05], inset(z, -0.04));
    addBox(put, ROOF, inset(x, 0.05), [height + 0.03, height + 0.07], inset(z, 0.05));
    const middle = (x[0] + x[1]) / 2;
    addBox(
        put,
        METAL,
        [middle - 0.3, middle + 0.2],
        [height + 0.05, height + 0.2],
        [(z[0] + z[1]) / 2 - 0.2, (z[0] + z[1]) / 2 + 0.25],
    );
    fronts.forEach((side) => addFront(put, shop, side));
}

// The lawn with its little open stage, and shaded tables round it.
function addLawn(put: Put): void {
    const stage = [
        [-56.85, 3.05],
        [-56.5, 2.55],
        [-55.6, 2.5],
        [-55.6, 2.85],
        [-56.1, 3.3],
        [-56.7, 3.3],
    ] as const;
    put(prism(stage, [0, 0.09]), TIMBER, [0, 0, 0]);
    for (const [x, z] of [
        [-56.7, 2.95],
        [-56.35, 2.62],
        [-55.7, 2.62],
    ] as const) {
        put(new CylinderGeometry(0.018, 0.018, 0.62, 6, 1, true), METAL, [x, 0.38, z]);
    }
    const edge = (lift: number, out: number) =>
        [
            [-57, 3.2],
            [-56.5, 2.45],
            [-55.45, 2.35],
        ].map(([x = 0, z = 0]) => [x + out, lift, z + out * 1.3]);
    put(band(edge(0.66, 0), edge(0.76, 0.6)), PLASTER, [0, 0, 0]);
    [
        [-56.4, 8.9],
        [-55.8, 9.3],
        [-55, 9.4],
        [-57, 5],
        [-57, 5.8],
        [-57, 6.6],
        [-54.4, 5.2],
        [-54.4, 6.2],
    ].forEach(([x = 0, z = 0], i) => addParasol(put, x, z, i % 2 ? CLAY : PLASTER));
}

// The monorail's western station: bowed ribs over the beam, with open sides.
function addMonorailRoof(put: Put): void {
    const [near, far] = [-52.35, -50.8] as const;
    const bow = (z: number) =>
        [0, 0.25, 0.5, 0.75, 1].map((share): readonly [number, number, number] => [
            near + (far - near) * share,
            1.45 + Math.sin(share * Math.PI) * 0.28,
            z,
        ]);
    const ribs = [-6.9, -5.6, -4.3, -3, -1.7, -0.6];
    ribs.forEach((z) => {
        addPipe(put, SAGE, bow(z), 0.03);
        for (const x of [near, far]) {
            addBox(put, SAGE, [x - 0.035, x + 0.035], [0, 1.46], [z - 0.035, z + 0.035]);
        }
    });
    ribs.slice(1).forEach((z, i) => {
        const lift = (line: ReturnType<typeof bow>) => line.map(([x, y, at]) => [x, y + 0.03, at]);
        put(band(lift(bow(z)), lift(bow(ribs[i] ?? z))), '#e6e2d6', [0, 0, 0]);
    });
    addBox(put, '#cfc8ba', [near - 0.02, near + 0.42], [0, 0.42], [-6.6, -0.8]);
}

// The walk in from Harbor Boulevard: plain pillars with a beam across, and rows of bus shelters.
function addEastGateway(put: Put): void {
    for (const x of [30.4, 31.7]) {
        for (const z of [-2.7, 3.35]) {
            addBox(put, CLAY, [x - 0.1, x + 0.1], [0, 0.72], [z - 0.1, z + 0.1]);
            put(slopes(0.3, 0.12, 0.3, 0), SAGE, [x, 0.78, z]);
        }
    }
}

const SHELTERS = [
    [29.65, -15.6],
    [29.65, -13.6],
    [29.65, -11.4],
    [29.65, -9.6],
    [29.65, -7.6],
] as const;
function addShelters(put: Put): void {
    for (const [x, z] of SHELTERS) {
        addBox(put, SAGE, [x - 0.16, x + 0.16], [0.42, 0.455], [z - 0.5, z + 0.5]);
        for (const end of [-0.44, 0.44]) {
            addBox(put, METAL, [x + 0.1, x + 0.125], [0, 0.42], [z + end - 0.012, z + end + 0.012]);
        }
        addBox(put, TIMBER, [x + 0.02, x + 0.09], [0.08, 0.11], [z - 0.3, z + 0.3]);
        addBox(put, TIMBER, [x + 0.04, x + 0.07], [0, 0.08], [z - 0.26, z + 0.26]);
    }
}

export function addShopsWest(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    SHOPS.forEach((shop) => addShop(put, shop));
    addLawn(put);
    addMonorailRoof(put);
    addEastGateway(put);
    addShelters(put);
}

export const shopsWestFootprints = (): readonly Flat[] => [
    ...SHOPS.map(({ x, z }) => rectangle(x, z).flat()),
    rectangle([-52.4, -51.9], [-6.6, -0.8]).flat(),
    ...SHELTERS.map(([x, z]) => rectangle([x, x + 0.14], [z - 0.45, z + 0.45]).flat()),
    ...[30.4, 31.7].flatMap((x) =>
        [-2.7, 3.35].map((z) => rectangle([x - 0.1, x + 0.1], [z - 0.1, z + 0.1]).flat()),
    ),
];
