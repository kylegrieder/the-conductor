import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Shape,
    type Mesh,
} from 'three';

import { WALL } from './architecture';
import type { Uniforms } from './materials';
import { alongRound, around, createPieces, type Put } from './pieces';
import { slopes, wedge } from './storefronts';

// Where the drawbridge meets the gate, from which everything below is measured in metres.
const GATE = [0.4, -40.15] as const;
const ACROSS = 0.1;
// The castle is drawn about half as tall again as life, like the other buildings nearby.
const UP = 0.15;

const STONE = '#788291';
const DARK_STONE = '#687382';
const BATTLEMENT = '#8c9097';
const SANDSTONE = '#b9ab97';
const PINK = '#e3a3a2';
const PALE = '#ebcfd0';
const LILAC = '#c9b8d4';
const CREAM = '#cfc6b4';
const BLUE = '#2a51a3';
const SKY = '#5d82c4';
const GOLD = '#d4af37';
const GLASS = '#33405a';
const LAID_IN: ReadonlyMap<unknown, number> = new Map([
    ...[STONE, DARK_STONE, BATTLEMENT, SANDSTONE].map((colour) => [colour, WALL.stone] as const),
    [BLUE, WALL.tiles],
]);
const ROUND = 18;

type Spot = readonly [x: number, back: number];

interface Round {
    readonly at: Spot;
    readonly radius: number;
    readonly from?: number;
    readonly to: number;
    readonly wall: string;
}
interface Block {
    readonly at: Spot;
    readonly size: readonly [width: number, depth: number];
    readonly from?: number;
    readonly to: number;
    readonly wall: string;
}

function createMason(put: Put) {
    const place = ([x, back]: Spot, height: number) =>
        [x * ACROSS, height * UP, -back * ACROSS] as const;
    const round = ({ at, radius, from = 0, to, wall }: Round, top = radius) => {
        const height = (to - from) * UP;
        const shape = new CylinderGeometry(top * ACROSS, radius * ACROSS, height, ROUND);
        put(alongRound(shape, radius * ACROSS), wall, place(at, (from + to) / 2));
    };
    const block = ({ at, size: [width, depth], from = 0, to, wall }: Block) => {
        const shape = new BoxGeometry(width * ACROSS, (to - from) * UP, depth * ACROSS);
        put(shape, wall, place(at, (from + to) / 2));
    };
    const finial = (at: Spot, height: number, tall = 1.5) =>
        put(new ConeGeometry(0.018, tall * UP, 5), GOLD, place(at, height + tall / 2));
    const cone = (at: Spot, radius: number, from: number, to: number, colour = BLUE) => {
        const shape = new ConeGeometry(radius * ACROSS, (to - from) * UP, ROUND);
        put(alongRound(shape, radius * ACROSS), colour, place(at, (from + to) / 2));
        const rim = new CylinderGeometry(radius * ACROSS, radius * 0.96 * ACROSS, 0.16 * UP, ROUND);
        put(rim, SANDSTONE, place(at, from - 0.08));
        finial(at, to - 0.2);
    };
    const hip = (at: Spot, [width, depth]: Spot, from: number, to: number, share = 0.02) => {
        const shape = slopes(width * ACROSS, (to - from) * UP, depth * ACROSS, share);
        put(shape, BLUE, place(at, (from + to) / 2));
    };
    // A ring of battlements that juts out on corbels.
    const crown = (at: Spot, radius: number, height: number, colour = BATTLEMENT) => {
        const [wide, narrow] = [radius * 1.24 * ACROSS, radius * ACROSS];
        const ledge = new CylinderGeometry(wide, narrow, 0.9 * UP, ROUND);
        put(alongRound(ledge, wide), colour, place(at, height - 0.45));
        around(8, (angle) => {
            const reach = radius * 1.12;
            const [x, back] = [at[0] + Math.sin(angle) * reach, at[1] + Math.cos(angle) * reach];
            const tooth = new BoxGeometry(radius * 0.5 * ACROSS, 0.9 * UP, 0.045);
            put(tooth, colour, place([x, back], height + 0.45), (piece) => {
                piece.rotation.y = -angle;
            });
        });
    };
    const wall = ([x0, back0]: Spot, [x1, back1]: Spot, height: number, colour = STONE) => {
        const [dx, dz] = [(x1 - x0) * ACROSS, -(back1 - back0) * ACROSS];
        const length = Math.hypot(dx, dz);
        const turn = (piece: { rotation: { y: number } }) => {
            piece.rotation.y = Math.atan2(-dz, dx);
        };
        const middle: Spot = [(x0 + x1) / 2, (back0 + back1) / 2];
        put(new BoxGeometry(length, height * UP, 0.09), colour, place(middle, height / 2), turn);
        put(new BoxGeometry(length, 0.04, 0.12), BATTLEMENT, place(middle, height - 0.9), turn);
        const teeth = Math.round(length / 0.2);
        for (let i = 0; i < teeth; i++) {
            const share = (i + 0.5) / teeth;
            const at: Spot = [x0 + (x1 - x0) * share, back0 + (back1 - back0) * share];
            put(new BoxGeometry(0.1, 0.8 * UP, 0.09), BATTLEMENT, place(at, height + 0.4), turn);
        }
    };
    // Narrow windows that look out from a round tower, towards the hub and to either side.
    const slits = ([x, back]: Spot, radius: number, height: number, tall = 1) => {
        for (const angle of [-1.2, 0, 1.2]) {
            const at: Spot = [x + Math.sin(angle) * radius, back - Math.cos(angle) * radius];
            const pane = new BoxGeometry(0.035, tall * UP, 0.02);
            put(pane, GLASS, place(at, height), (piece) => {
                piece.rotation.y = angle;
            });
        }
    };
    return { place, round, block, finial, cone, hip, crown, wall, slits };
}
type Mason = ReturnType<typeof createMason>;

// The gatehouse is one thick wall with an arch cut through it, so that people can walk in.
function addGatehouse(put: Put, { place, block, round }: Mason): void {
    const [half, tall] = [0.46, 8.4 * UP];
    const [reach, spring] = [0.24, 2.4 * UP];
    const front = new Shape();
    front.moveTo(-half, 0).lineTo(-reach, 0).lineTo(-reach, spring);
    front.absarc(0, spring, reach, Math.PI, 0, true);
    front.lineTo(reach, 0).lineTo(half, 0).lineTo(half, tall).lineTo(-half, tall);
    const wall = new ExtrudeGeometry(front, { depth: 1, bevelEnabled: false, curveSegments: 8 });
    put(wall, STONE, [0, 0, -1]);
    const surround = new Shape();
    surround.absarc(0, spring, reach + 0.05, 0, Math.PI, false);
    surround.absarc(0, spring, reach, Math.PI, 0, true);
    const gold = new ExtrudeGeometry(surround, { depth: 0.04, bevelEnabled: false });
    put(gold, '#c9a052', [0, 0, 0]);
    block({ at: [0, -0.3], size: [3.4, 0.8], from: 6, to: 9.4, wall: DARK_STONE });
    put(new BoxGeometry(0.13, 0.15, 0.02), '#e8dcb8', place([0, -0.8], 7));
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.035, 3.6 * UP, 0.02), '#1c1f2a', place([side * 2.4, -0.1], 6.6));
        round({ at: [side * 3.4, -0.2], radius: 0.8, from: 6, to: 8.8, wall: DARK_STONE });
        block({ at: [side * 3.4, 0], size: [2, 1], from: 8.4, to: 9.1, wall: BATTLEMENT });
    }
}

function addFrontTowers({ round, block, cone, hip, crown, wall }: Mason): void {
    for (const side of [-1, 1]) {
        const at: Spot = [side * 5.6, 0.6];
        round({ at, radius: 2.1, to: 9, wall: STONE }, 1.9);
        crown(at, 1.9, 9);
        cone(at, 1.3, 9, 11.4);
    }
    const corner: Spot = [-11.4, 3.5];
    block({ at: corner, size: [4.2, 4.2], to: 8.4, wall: STONE });
    block({ at: corner, size: [5, 5], from: 7.8, to: 8.8, wall: BATTLEMENT });
    for (const along of [-2, -0.7, 0.7, 2]) {
        for (const [x, back] of [
            [along, -2.25],
            [along, 2.25],
            [-2.25, along],
            [2.25, along],
        ] as const) {
            const at: Spot = [corner[0] + x, corner[1] + back];
            block({ at, size: [0.7, 0.7], from: 8.8, to: 9.5, wall: BATTLEMENT });
        }
    }
    for (const [at, radius] of [
        [corner, 1.5],
        [[-11, 7.5], 1.3],
    ] as const) {
        round({ at, radius, from: 8, to: 10, wall: PINK });
        cone(at, radius * 1.2, 10, 13);
    }
    const rounds: readonly (readonly [Spot, number, number, number, boolean])[] = [
        [[-16.3, 9.5], 2, 7.8, 11.8, true],
        [[-20.5, 16], 1.6, 7.6, 10.8, false],
        [[17.8, 13], 1.7, 8.6, 12.4, false],
    ];
    for (const [at, radius, eaves, top, band] of rounds) {
        round({ at, radius: radius * 1.06, to: eaves, wall: STONE }, radius);
        if (band) round({ at, radius: radius * 0.95, from: eaves, to: eaves + 0.9, wall: PINK });
        cone(at, radius * 1.2, eaves + (band ? 0.7 : 0), top);
    }
    const east: Spot = [11.2, 3.5];
    round({ at: east, radius: 2.5, to: 8.4, wall: STONE }, 2.1);
    crown(east, 2.2, 8.6);
    round({ at: east, radius: 1.5, from: 8.4, to: 10, wall: PINK });
    cone(east, 1.8, 10, 15);
    const last: Spot = [24, 16.5];
    round({ at: last, radius: 1.5, to: 9.6, wall: STONE }, 1.3);
    round({ at: last, radius: 1.7, from: 9.4, to: 11, wall: BLUE }, 0.9);
    round({ at: last, radius: 0.8, from: 10.8, to: 12, wall: STONE });
    cone(last, 1.1, 12, 14.5);
    block({ at: [12, 9], size: [5, 5], to: 10, wall: DARK_STONE });
    hip([12, 9], [5.8, 5.8], 10, 13.8, 0.1);
    for (const [from, to, height] of [
        [[-20.5, 16], [-16.3, 9.5], 7],
        [[-16.3, 9.5], [-11.4, 3.5], 7.2],
        [[-11.4, 3.5], [-5.6, 0.6], 7],
        [[5.6, 0.6], [11.2, 3.5], 7],
        [[11.2, 3.5], [17.8, 13], 6.4],
        [[17.8, 13], [24, 16.5], 7],
    ] as const) {
        wall(from, to, height);
    }
}

// The pink and lilac towers that rise behind the walls.
function addKeep(put: Put, mason: Mason): void {
    const { place, round, block, cone, hip, crown, finial, slits } = mason;
    const keep: Spot = [0, 5.8];
    block({ at: keep, size: [6.8, 7.6], from: 6.2, to: 10.2, wall: PINK });
    block({ at: keep, size: [7.4, 8.2], from: 10.2, to: 10.8, wall: CREAM });
    block({ at: keep, size: [7.2, 8], from: 10.8, to: 12.8, wall: PALE });
    hip(keep, [7.4, 8.2], 12.8, 18.4, 0.05);
    finial(keep, 18.2, 2);
    block({ at: [0, 1.7], size: [1.8, 0.9], from: 9, to: 14.4, wall: CREAM });
    put(wedge(0.2, 0.2, 0.1), CREAM, place([0, 1.7], 14.4));
    for (const height of [9.6, 12.8]) {
        put(new BoxGeometry(0.1, 1.8 * UP, 0.02), '#4f8f96', place([0, 1.2], height));
    }
    for (const side of [-1, 1]) {
        const at: Spot = [side * 3.5, 2];
        round({ at, radius: 0.5, from: 9, to: 10.6, wall: CREAM }, 0.95);
        round({ at, radius: 0.95, from: 10.6, to: 13.8, wall: PALE });
        cone(at, 1.15, 13.8, 17);
    }
    const west: Spot = [-6.4, 6.4];
    block({ at: west, size: [2.9, 2.9], to: 12.2, wall: PINK });
    block({ at: west, size: [3.7, 3.7], from: 12, to: 14, wall: PALE });
    block({ at: west, size: [3.9, 3.9], from: 11.6, to: 12.1, wall: CREAM });
    hip(west, [4.4, 4.4], 14, 17.8);
    for (const side of [-1, 0, 1]) {
        put(new BoxGeometry(0.05, 0.9 * UP, 0.02), GLASS, place([west[0] + side, 4.5], 13));
    }
    finial(west, 17.6, 1.8);

    const tall: Spot = [3.4, 8.4];
    round({ at: tall, radius: 1.75, to: 16, wall: LILAC }, 1.6);
    crown(tall, 1.75, 16.6, SANDSTONE);
    slits(tall, 1.42, 18);
    round({ at: tall, radius: 1.4, from: 16, to: 19.4, wall: PALE });
    crown(tall, 1.4, 19.8, SANDSTONE);
    round({ at: tall, radius: 1.15, from: 19.4, to: 21, wall: PALE });
    cone(tall, 1.4, 21, 25);
    round({ at: [4.7, 8.8], radius: 0.5, from: 19, to: 21, wall: PALE });
    cone([4.7, 8.8], 0.65, 21, 23);

    const rear: Spot = [-1.2, 11.5];
    round({ at: rear, radius: 1, to: 15.4, wall: LILAC });
    crown(rear, 0.9, 15.6, SANDSTONE);
    cone(rear, 0.8, 15.4, 18.4);
}

function addRoofs(put: Put, { place, block, hip, finial }: Mason): void {
    const chapel: Spot = [7.4, 6];
    block({ at: chapel, size: [5.6, 6], to: 10, wall: PALE });
    hip(chapel, [6.4, 6.8], 10, 13, 0.5);
    // Pointed windows between gilded pinnacles, along the side that faces the hub.
    for (const along of [-2.1, -0.7, 0.7, 2.1]) {
        put(new BoxGeometry(0.06, 1.7 * UP, 0.02), GLASS, place([7.4 + along, 2.98], 8.9));
    }
    for (const along of [-2.8, -1.4, 0, 1.4, 2.8]) finial([7.4 + along, 2.8], 9.9, 1.6);
    // Rows of pale tiles stripe the chapel's roof.
    for (const [height, share] of [
        [10.6, 0.93],
        [11.6, 0.77],
        [12.5, 0.62],
    ] as const) {
        const stripe = slopes(0.65 * share, 0.03, 0.69 * share, 0.95);
        put(stripe, SKY, place(chapel, height));
    }
    put(new BoxGeometry(0.32, 0.05, 0.02), GOLD, place(chapel, 13.2));
    put(new CylinderGeometry(0.045, 0.06, 2 * UP, 8), '#a8743a', place([7.4, 6], 13.8));
    put(new ConeGeometry(0.045, 4 * UP, 8), GOLD, place([7.4, 6], 16.6));

    block({ at: [-8.6, 5], size: [4.4, 4.4], to: 8.2, wall: PINK });
    hip([-8.6, 5], [4.8, 4.8], 8.2, 10.4, 0.45);
    finial([-8.6, 5], 10.2, 1);
    const hall = Math.atan2(9.5, 6.6);
    const ridge = (piece: { rotation: { y: number } }) => {
        piece.rotation.y = hall + Math.PI / 2;
    };
    put(new BoxGeometry(0.5, 7.4 * UP, 0.86), DARK_STONE, place([16, 6.6 + 4.4], 3.7), ridge);
    put(wedge(0.6, 3.4 * UP, 0.9), BLUE, place([16, 6.6 + 4.4], 7.4), ridge);
}

export function createCastle(uniforms: Uniforms): Mesh {
    const pieces = createPieces({ windowed: true });
    const lay = pieces.group(...GATE);
    const put: Put = (shape, colour, at, adjust, windows = LAID_IN.get(colour)) =>
        lay(shape, colour, at, adjust, windows);
    const mason = createMason(put);
    addGatehouse(put, mason);
    addFrontTowers(mason);
    addKeep(put, mason);
    addRoofs(put, mason);
    return pieces.build(uniforms);
}
