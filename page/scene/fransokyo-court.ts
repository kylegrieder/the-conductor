import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addWords } from './block-letters';
import { addBox } from './boxes';
import {
    addPaperLantern,
    CANNERY_AT,
    metres,
    STREETSIDE_AT,
    wallAt,
    WHITE_LAMP,
    type Frame,
} from './fransokyo-walls';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { band } from './shapes';
import { addFence, addTimber, alongLine, type Point } from './timber';

const [TIMBER, TEAL, CREAM, IRON] = ['#7a4a30', '#1f8a80', '#f4e8cc', '#2a2a2a'];
const [EMBER, AWNING, YELLOW] = ['#dc4a22', '#f0801e', '#f2c22e'];
const BRICK = '#9a5a46';

const at = (pieces: Pieces, { x, z, turn }: Frame): Put => pieces.group(x, z, 1, { turn });

const RITA: Frame = { x: -9.15, z: 37.4, turn: CANNERY_AT.turn };

// The koi that turns in the wind on three struts, with its mouth open.
function addKoi(put: Put, y: number): void {
    around(3, (angle) => {
        const foot: Point = [Math.sin(angle) * 0.1, 0.6, Math.cos(angle) * 0.1];
        addTimber(put, '#c9ccce', foot, [0, y - 0.05, 0], 0.012);
    });
    const body = (colour: string, size: readonly [number, number, number], lift: number) =>
        put(new SphereGeometry(1, 10, 7), colour, [0, y + lift, 0], (piece) => {
            piece.scale.set(...size);
        });
    body('#e2561f', [0.15, 0.085, 0.075], 0.008);
    body('#f6efe0', [0.146, 0.08, 0.072], -0.008);
    put(new TorusGeometry(0.05, 0.016, 5, 10).rotateY(Math.PI / 2), YELLOW, [0.128, y, 0]);
    put(new CylinderGeometry(0.044, 0.044, 0.02, 10).rotateZ(Math.PI / 2), '#5a1f14', [
        0.125,
        y,
        0,
    ]);
    for (const side of [-1, 1]) {
        put(new SphereGeometry(0.02, 6, 4), '#ffffff', [0.075, y + 0.03, side * 0.06]);
        put(new SphereGeometry(0.011, 5, 4), IRON, [0.08, y + 0.032, side * 0.075]);
        put(new ConeGeometry(0.05, 0.1, 4), '#e2561f', [-0.18, y + side * 0.03, 0], (fin) => {
            fin.rotation.z = -Math.PI / 2 - side * 0.5;
            fin.scale.z = 0.25;
        });
    }
}

// Rita's Turbine Blenders, an eight-sided stand painted all over with advertisements.
function addRitas(pieces: Pieces): void {
    const put = at(pieces, RITA);
    const drum = (radius: number, low: number, high: number, colour: string) =>
        put(new CylinderGeometry(radius, radius, high - low, 8).rotateY(Math.PI / 8), colour, [
            0,
            (low + high) / 2,
            0,
        ]);
    drum(0.3, 0, 0.2, '#c82a24');
    drum(0.3, 0.2, 0.56, EMBER);
    drum(0.36, 0.56, 0.585, '#8e2a26');
    put(new CylinderGeometry(0.04, 0.35, 0.05, 8).rotateY(Math.PI / 8), '#eef0ea', [0, 0.61, 0]);
    around(8, (angle) => {
        const turned = angle + Math.PI / 8;
        const [x, z] = [Math.sin(turned) * 0.3, Math.cos(turned) * 0.3];
        addTimber(put, TEAL, [x, 0, z], [x, 0.56, z], 0.034);
        // Every panel is lettered in cream and yellow
        const side = pieces.group(RITA.x, RITA.z, 1, { turn: RITA.turn + angle });
        addBox(side, CREAM, [-0.075, 0.075], [0.47, 0.5], [0.27, 0.281]);
        addBox(side, YELLOW, [-0.06, 0.06], [0.42, 0.445], [0.27, 0.281]);
    });
    // Three counters under orange awnings, towards the umbrellas
    for (const turn of [Math.PI, Math.PI * 0.75, Math.PI * 1.25]) {
        const face: Frame = { ...RITA, turn: RITA.turn + turn };
        const side = at(pieces, face);
        addBox(side, '#33505c', [-0.085, 0.085], [0.13, 0.26], [0.27, 0.283]);
        addBox(side, CREAM, [-0.1, 0.1], [0.11, 0.13], [0.27, 0.32]);
        side(new BoxGeometry(0.22, 0.012, 0.16), AWNING, [0, 0.285, 0.34], (awning) => {
            awning.rotation.x = 0.5;
        });
        if (turn !== Math.PI) continue;
        addBox(side, YELLOW, [-0.12, 0.12], [0.335, 0.41], [0.27, 0.296]);
        addBox(side, '#1f5f9e', [-0.11, 0.11], [0.343, 0.402], [0.27, 0.3]);
        const look = { gap: 0.04, base: 0.352, height: 0.042, colour: YELLOW, flat: true } as const;
        addWords(pieces, { ...face, across: 0, out: 0.304 }, 'RITAS', look);
    }
    addKoi(put, 0.96);
}

// A lean-to roof on posts, from its low edge at the front to the wall behind.
interface LeanTo {
    readonly from: readonly [x: number, y: number];
    readonly to: readonly [x: number, y: number];
    readonly sides: readonly [number, number];
}
function addLeanTo(put: Put, { from, to, sides: [n, s] }: LeanTo, roof: string): void {
    const edge = ([x, y]: readonly [number, number], lift: number): readonly Point[] => [
        [x, y + lift, n],
        [x, y + lift, s],
    ];
    const west = from[0] < to[0];
    const [left, right] = west ? [from, to] : [to, from];
    put(band(edge(left, 0), edge(right, 0)), roof, [0, 0, 0]);
    put(band(edge(right, -0.02), edge(left, -0.02)), TIMBER, [0, 0, 0]);
    addTimber(put, TIMBER, [from[0], from[1] - 0.02, n], [from[0], from[1] - 0.02, s], 0.035);
}

// Lucky Fortune Cookery's open front, with the neon dragon on its roof.
const FORTUNE: LeanTo = {
    from: [-2.15, metres(3.5)],
    to: [-1.49, metres(5.9)],
    sides: [-1.5, 0.05],
};
function addLuckyFortune(pieces: Pieces): void {
    const put = at(pieces, STREETSIDE_AT);
    addLeanTo(put, FORTUNE, '#dbe2de');
    for (const z of [-1.46, -0.96, -0.46, 0.01])
        addBox(put, BRICK, [-2.17, -2.1], [0, metres(3.3)], [z - 0.035, z + 0.035], WALL.brick);
    for (const [i, z] of [-1.21, -0.71, -0.22].entries()) {
        addTimber(put, IRON, [-2.1, 0.365, z], [-2.1, 0.41, z], 0.008);
        addPaperLantern(put, [-2.1, 0.375, z], 0.042, i % 2 ? '#ffd890' : WHITE_LAMP);
        const disc = new CylinderGeometry(0.16, 0.16, 0.02, 14).rotateZ(Math.PI / 2);
        put(disc, '#a8895a', [-1.505, 0.24, z]);
    }
    const front = wallAt(STREETSIDE_AT, [-1.95, -0.72], 'west');
    const sign = at(pieces, front);
    const wave = Array.from({ length: 15 }, (_, i): Point => {
        const share = i / 14;
        return [(share - 0.5) * 1.3, 0.6 + 0.045 * Math.sin(share * 9) + share * 0.1, 0];
    });
    alongLine(wave, (from, to) => addTimber(sign, '#2fe07a', from, to, 0.026, 0.026, WALL.neon));
    for (const across of [-0.5, 0, 0.5])
        addTimber(sign, IRON, [across, 0.45, 0], [across, 0.64, 0], 0.012);
    const [hx, hy] = wave.at(-1) ?? [0, 0];
    sign(
        new ConeGeometry(0.05, 0.13, 5),
        '#2fe07a',
        [hx + 0.03, hy + 0.01, 0],
        (head) => {
            head.rotation.z = -Math.PI / 2;
        },
        WALL.neon,
    );
    for (const lift of [0.03, 0.06, 0.085])
        addTimber(
            sign,
            '#ff4a5a',
            [hx, hy + 0.01, 0],
            [hx - 0.09, hy + lift + 0.02, 0],
            0.012,
            0.012,
            WALL.neon,
        );
    ['LUCKY', 'FORTUNE', 'COOKERY'].forEach((word, i) =>
        addWords(pieces, { ...front, across: (i - 1) * 0.4 + 0.02, out: 0.02 }, word, {
            gap: 0.053,
            base: 0.66 + i * 0.03,
            height: 0.062,
            colour: ['#ffb03a', '#ff5a4a', '#ffb03a'][i] ?? '#ffb03a',
            glow: true,
        }),
    );
    for (const across of [-0.4, 0.02, 0.44])
        addTimber(sign, IRON, [across, 0.45, 0.01], [across, 0.69, 0.01], 0.01);
}

// The porch that Cocina Cucamonga shares with the makers' market.
const MARKET: LeanTo = { from: [1.25, metres(4.6)], to: [0.96, metres(5.9)], sides: [0, 1.36] };
function addMarket(pieces: Pieces): void {
    const put = at(pieces, CANNERY_AT);
    addLeanTo(put, MARKET, '#6b7a86');
    addBox(put, YELLOW, [1.25, 1.275], [metres(4.6) - 0.01, metres(4.6) + 0.03], [0, 1.36]);
    for (const z of [0.03, 0.46, 0.9, 1.33]) {
        addTimber(put, TIMBER, [1.23, 0, z], [1.23, metres(4.5), z], 0.04);
        addBox(put, '#a79d8f', [1.2, 1.26], [0, 0.05], [z - 0.03, z + 0.03]);
    }
    const front = wallAt(CANNERY_AT, [1.25, 0.68], 'east');
    const face = at(pieces, front);
    ['#8a6ad0', '#8a6ad0', '#58c06a', '#f0c83a', '#ee7ab0', '#7a4ac0'].forEach((colour, i) => {
        const across = (i - 2.5) * 0.2;
        addBox(face, CREAM, [across - 0.055, across + 0.055], [0.36, 0.5], [-0.012, 0]);
        addBox(face, colour, [across - 0.055, across + 0.055], [0.46, 0.5], [-0.013, 0.004]);
        addBox(face, IRON, [across - 0.025, across + 0.025], [0.385, 0.44], [-0.013, 0.004]);
    });
    for (const [across, words] of [
        [-0.32, 'MAKERS'],
        [0.32, 'MARKET'],
    ] as const) {
        addBox(face, TIMBER, [across - 0.17, across + 0.17], [0.27, 0.345], [-0.012, 0.004]);
        addBox(face, CREAM, [across - 0.16, across + 0.16], [0.278, 0.337], [-0.008, 0.009]);
        const look = {
            gap: 0.045,
            base: 0.287,
            height: 0.04,
            colour: '#a83a26',
            flat: true,
        } as const;
        addWords(pieces, { ...front, across, out: 0.012 }, words, look);
    }
    const roof = wallAt(CANNERY_AT, [1.13, 0.5], 'east');
    const sign = at(pieces, roof);
    addBox(sign, '#1c2a24', [-0.3, 0.3], [0.63, 0.87], [-0.015, 0.015]);
    for (const y of [0.63, 0.86])
        addBox(sign, YELLOW, [-0.31, 0.31], [y, y + 0.012], [-0.018, 0.02], WALL.neon);
    for (const across of [-0.31, 0.3])
        addBox(sign, YELLOW, [across, across + 0.012], [0.63, 0.87], [-0.018, 0.02], WALL.neon);
    for (const across of [-0.2, 0.2])
        addTimber(sign, IRON, [across, 0.54, 0], [across, 0.65, 0], 0.014);
    const neon = { height: 0.075, colour: '#ffe04a', glow: true, flat: true } as const;
    addWords(pieces, { ...roof, across: 0, out: 0.02 }, 'COCINA', {
        ...neon,
        gap: 0.07,
        base: 0.765,
    });
    addWords(pieces, { ...roof, across: 0, out: 0.02 }, 'CUCAMONGA', {
        ...neon,
        gap: 0.062,
        base: 0.66,
    });
}

// The beer hall: a yellow loft on stout posts, with the bar open below it.
const LOFT = {
    west: 0.1,
    east: 1.48,
    north: -1.5,
    south: -1,
    floor: 0.5,
    top: metres(9.4),
} as const;
function addBeerHall(pieces: Pieces): void {
    const { west, east, north, south, floor, top } = LOFT;
    const put = at(pieces, CANNERY_AT);
    addBox(
        put,
        '#e2c47a',
        [west + 0.03, east - 0.03],
        [floor, top - 0.03],
        [north + 0.09, south - 0.01],
        WALL.planks,
    );
    addBox(
        put,
        '#8a6a50',
        [west - 0.02, east + 0.02],
        [top - 0.03, top],
        [north - 0.02, south + 0.02],
    );
    addBox(put, TIMBER, [west, east], [floor - 0.04, floor], [north - 0.04, south]);
    for (const x of [west + 0.03, 0.56, 1.02, east - 0.03])
        for (const z of [north, south - 0.03]) {
            addTimber(put, TIMBER, [x, 0, z], [x, floor - 0.04, z], 0.045);
            if (z === north && x < east - 0.1)
                addTimber(put, TIMBER, [x, 0.3, z], [x + 0.15, floor - 0.04, z], 0.026);
        }
    addFence(
        put,
        [
            [west, floor, north - 0.02],
            [east, floor, north - 0.02],
        ],
        { colour: CREAM, height: 0.12, bars: 3, gap: 0.23, thick: 0.01 },
    );
    for (const [x, colour] of [
        [0.45, '#c8302a'],
        [1.05, '#e24a3a'],
    ] as const)
        addBox(
            put,
            colour,
            [x - 0.14, x + 0.14],
            [floor + 0.02, floor + 0.11],
            [north - 0.036, north - 0.03],
        );
    addBox(put, '#dfe4e2', [0.4, 1.2], [0, 0.42], [-1.28, -1.02], WALL.ribs);
    addBox(put, '#c8302a', [0.39, 1.21], [0, 0.12], [-1.3, -1.03]);
    addBox(put, '#33505c', [0.5, 1.1], [0.14, 0.3], [-1.29, -1.04]);
    const door = at(pieces, wallAt(CANNERY_AT, [0.8, north + 0.09], 'north'));
    addBox(door, CREAM, [-0.09, 0.09], [floor + 0.02, 0.86], [-0.0033, 0.01]);
    addBox(door, '#b04a30', [-0.07, 0.07], [floor + 0.02, 0.84], [-0.0053, 0.016]);
}

// The brewery's twin gables, each over a blue roller door.
function addBrewery(pieces: Pieces): void {
    const front = wallAt(CANNERY_AT, [-0.765, -1.45], 'north');
    const put = at(pieces, front);
    for (const across of [0.185, -0.185]) {
        const [low, ridge] = [metres(8.1), metres(9)];
        addBox(put, TEAL, [across - 0.14, across + 0.14], [0.02, 0.6], [-0.004, 0.012]);
        addBox(put, '#3a6c9c', [across - 0.115, across + 0.115], [0.02, 0.575], [-0.006, 0.018]);
        addBox(put, CREAM, [across - 0.095, across + 0.095], [0.28, 0.4], [-0.0073, 0.022]);
        addBox(put, IRON, [across - 0.087, across + 0.087], [0.288, 0.392], [-0.0087, 0.026]);
        for (const side of [-1, 1]) {
            addTimber(put, TEAL, [across + side * 0.185, low, 0.01], [across, ridge, 0.01], 0.026);
            // The brush strokes painted under each gable
            const stroke = across + side * 0.045;
            addBox(
                put,
                '#4a86c8',
                [stroke - 0.032, stroke + 0.032],
                [0.71, 0.725],
                [-0.0027, 0.008],
            );
            addBox(
                put,
                '#4a86c8',
                [stroke - 0.032, stroke + 0.032],
                [0.75, 0.765],
                [-0.0027, 0.008],
            );
            addBox(put, '#4a86c8', [stroke - 0.007, stroke + 0.007], [0.68, 0.79], [-0.003, 0.009]);
        }
    }
}

// The timber pergola beside the wharf, with two old boats upturned on its beams.
const PERGOLA = { west: -0.6, east: 1, north: -2.04, south: -1.66, high: 0.42 } as const;
const PERGOLA_POSTS = [-0.55, -0.05, 0.4, 0.95].flatMap((x) =>
    [PERGOLA.north + 0.03, PERGOLA.south - 0.03].map((z) => [x, z] as const),
);
function addPergola(pieces: Pieces): void {
    const { west, east, north, south, high } = PERGOLA;
    const put = at(pieces, CANNERY_AT);
    for (const [x, z] of PERGOLA_POSTS) addTimber(put, TIMBER, [x, 0, z], [x, high, z], 0.045);
    for (const z of [north + 0.03, south - 0.03])
        addTimber(put, TIMBER, [west, high - 0.02, z], [east, high - 0.02, z], 0.04);
    for (let i = 0; i < 11; i++) {
        const x = west + 0.04 + (i * (east - west - 0.08)) / 10;
        addTimber(
            put,
            TIMBER,
            [x, high + 0.012, north - 0.05],
            [x, high + 0.012, south + 0.05],
            0.026,
        );
    }
    const middle = (north + south) / 2;
    for (const [x, hull] of [
        [0.61, '#e8b45a'],
        [-0.09, '#b86458'],
    ] as const) {
        const shell = new SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
        put(shell, hull, [x, high + 0.02, middle], (boat) => boat.scale.set(0.12, 0.09, 0.3));
        addBox(
            put,
            '#f2ede0',
            [x - 0.125, x + 0.125],
            [high + 0.02, high + 0.034],
            [middle - 0.2, middle + 0.2],
        );
    }
    // Paper flags along the side towards the beer hall
    addTimber(put, IRON, [west, high + 0.13, south], [east, high + 0.13, south], 0.005);
    for (const x of [west, east])
        addTimber(put, TIMBER, [x, high - 0.02, south], [x, high + 0.14, south], 0.02);
    for (let i = 0; i < 11; i++) {
        const x = west + 0.1 + i * 0.133;
        addBox(
            put,
            i % 2 ? '#c8302a' : '#f4f0e6',
            [x - 0.03, x + 0.03],
            [high + 0.08, high + 0.13],
            [south - 0.002, south + 0.002],
        );
    }
}

const LAMPS = [
    [-10.35, 37.5],
    [-8.75, 38.75],
    [-10.75, 39.35],
] as const;
function addLamp(pieces: Pieces, [x, z]: (typeof LAMPS)[number]): void {
    const put = pieces.group(x, z, 1, { turn: CANNERY_AT.turn });
    put(new CylinderGeometry(0.014, 0.022, 0.62, 6), '#5f9a94', [0, 0.31, 0]);
    addBox(put, '#5f9a94', [-0.12, 0.12], [0.56, 0.572], [-0.006, 0.006]);
    for (const side of [-0.11, 0.11]) {
        put(new ConeGeometry(0.045, 0.04, 7), '#a8684a', [side, 0.545, 0]);
        put(new SphereGeometry(0.026, 6, 4), '#ffe2b0', [side, 0.515, 0], undefined, WALL.neon);
    }
}

export function addFransokyoCourt(pieces: Pieces): void {
    addRitas(pieces);
    addLuckyFortune(pieces);
    addMarket(pieces);
    addBeerHall(pieces);
    addBrewery(pieces);
    addPergola(pieces);
    for (const lamp of LAMPS) addLamp(pieces, lamp);
}

const block = (frame: Frame, [w, e, n, s]: readonly [number, number, number, number]): Flat =>
    placed(frame, [
        [w, n],
        [e, n],
        [e, s],
        [w, s],
    ]);

export const courtFootprints = (): readonly Flat[] => [
    circle(RITA.x, RITA.z, 0.34),
    block(STREETSIDE_AT, [-2.19, -1.5, -1.5, 0.06]),
    block(CANNERY_AT, [0.97, 1.28, 0, 1.36]),
    block(CANNERY_AT, [LOFT.west, LOFT.east, LOFT.north - 0.04, LOFT.south]),
    ...PERGOLA_POSTS.map(([x, z]) => block(CANNERY_AT, [x - 0.03, x + 0.03, z - 0.03, z + 0.03])),
    ...LAMPS.map(([x, z]) => circle(x, z, 0.03)),
];
// Nothing grows among the tables, which are shaded by umbrellas from wall to wall.
const COURT: Flat = [
    -12.9, 37.15, -10.2, 36.9, -9.2, 36.7, -8.3, 37.1, -7.6, 38.1, -8.2, 39.6, -9.6, 40.2, -10.6,
    39.9, -11.9, 38.3,
];
export const courtRoofs = (): readonly Flat[] => [
    COURT,
    circle(RITA.x, RITA.z, 0.42),
    block(CANNERY_AT, [PERGOLA.west, PERGOLA.east, PERGOLA.north, PERGOLA.south]),
];
