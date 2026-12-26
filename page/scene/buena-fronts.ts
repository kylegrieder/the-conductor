import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addRailing } from './front-details';
import type { Pieces, Put } from './pieces';
import { slopes } from './shapes';

export const [TILE, CREAM, IRON, TAR] = ['#8c4a3a', '#ede3cc', '#2c2a28', '#a9a8a2'];
const [GLASS, DOOR] = ['#39474a', '#4a3a30'];
// The top of the shop windows, and the board above them.
const [SHOP, BOARD] = [0.33, 0.39];

export interface Shop {
    // Its share of the row, against its neighbours.
    readonly width: number;
    readonly high: number;
    readonly wall: string;
    readonly trim: string;
    // One of the window patterns in architecture.ts.
    readonly pattern?: number;
    readonly board?: string;
    readonly awning?: readonly [string, string];
    readonly parapet?: 'stepped' | 'curved';
    readonly balcony?: true;
    // Upright ribs between the shop and the roof.
    readonly ribs?: { readonly count: number; readonly colour: string };
    // A strip of clay tiles along the street, with a flat roof behind.
    readonly tiled?: true;
}

export interface ShopRow {
    readonly from: readonly [x: number, z: number];
    // The shops face to the right of somebody who walks from one end to the other.
    readonly to: readonly [x: number, z: number];
    readonly depth: number;
    readonly shops: readonly Shop[];
}

interface Place {
    readonly put: Put;
    readonly x: number;
    readonly wide: number;
    readonly depth: number;
}

// A roof with one slope, from its eaves in front up to an upright back.
export function shed(width: number, rise: number, depth: number): BufferGeometry {
    const [w, d] = [width / 2, depth / 2];
    const [a, b] = [
        [-w, 0, d],
        [w, 0, d],
    ];
    const [c, e] = [
        [w, rise, -d],
        [-w, rise, -d],
    ];
    const [f, g] = [
        [w, 0, -d],
        [-w, 0, -d],
    ];
    const faces = [a, b, c, a, c, e, f, g, e, f, e, c, b, f, c, g, a, e];
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(faces.flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
}

function addShopWindows({ put, x, wide }: Place, { trim, board, wall }: Shop): void {
    put(new BoxGeometry(wide * 0.94, SHOP, 0.03), trim, [x, SHOP / 2, 0.004]);
    const pane = wide * 0.32;
    for (const side of [-1, 1]) {
        put(new BoxGeometry(pane, 0.21, 0.012), GLASS, [x + side * wide * 0.27, 0.185, 0.022]);
        put(new BoxGeometry(pane, 0.06, 0.014), wall, [x + side * wide * 0.27, 0.04, 0.022]);
    }
    put(new BoxGeometry(Math.min(0.13, wide * 0.18), 0.27, 0.012), DOOR, [x, 0.14, 0.022]);
    put(new BoxGeometry(wide, 0.055, 0.05), board ?? trim, [x, BOARD - 0.02, 0.015]);
}

function addAwning({ put, x, wide }: Place, colours: readonly [string, string]): void {
    const stripes = Math.max(3, Math.round(wide / 0.13) | 1);
    const each = (wide * 0.9) / stripes;
    for (let i = 0; i < stripes; i++) {
        const at = [x + (i - (stripes - 1) / 2) * each, 0.345, 0.095] as const;
        put(new BoxGeometry(each, 0.012, 0.16), colours[i % 2] ?? colours[0], at, (cloth) => {
            cloth.rotation.x = 0.42;
        });
    }
}

function addTop({ put, x, wide, depth }: Place, shop: Shop): void {
    const { high, trim, wall, parapet, tiled } = shop;
    put(new BoxGeometry(wide * 1.005, 0.035, 0.07), trim, [x, high - 0.02, 0.012]);
    if (tiled) {
        const deep = Math.min(depth, 0.5);
        put(shed(wide * 1.01, 0.13, deep), TILE, [x, high, 0.07 - deep / 2]);
    } else {
        put(new BoxGeometry(wide, 0.06, 0.04), wall, [x, high + 0.03, -0.02]);
        put(new BoxGeometry(wide * 1.005, 0.015, 0.055), trim, [x, high + 0.065, -0.02]);
    }
    put(new BoxGeometry(wide * 0.96, 0.012, depth * 0.96), TAR, [x, high + 0.006, -depth / 2]);
    if (parapet === 'stepped') {
        put(new BoxGeometry(wide * 0.62, 0.09, 0.05), wall, [x, high + 0.11, -0.02]);
        put(new BoxGeometry(wide * 0.32, 0.07, 0.05), wall, [x, high + 0.19, -0.02]);
        put(new BoxGeometry(wide * 0.35, 0.018, 0.065), trim, [x, high + 0.23, -0.02]);
    }
    if (parapet === 'curved') {
        const arch = new CylinderGeometry(1, 1, 0.05, 14, 1, false, 0, Math.PI)
            .rotateZ(Math.PI / 2)
            .rotateY(Math.PI / 2)
            .scale(wide * 0.3, 0.14, 1);
        put(arch, wall, [x, high + 0.06, -0.02]);
    }
}

function addShop(place: Place, shop: Shop): void {
    const { put, x, wide, depth } = place;
    const { high, wall, trim, pattern = WALL.arcade, awning, balcony, ribs } = shop;
    const body = new BoxGeometry(wide, high - BOARD, depth);
    put(body, wall, [x, (high + BOARD) / 2, -depth / 2], undefined, pattern);
    put(new BoxGeometry(wide, BOARD, depth), wall, [x, BOARD / 2, -depth / 2]);
    addShopWindows(place, shop);
    addTop(place, shop);
    if (awning) addAwning(place, awning);
    if (ribs) {
        for (let i = 0; i < ribs.count; i++) {
            const at = x + ((i + 0.5) / ribs.count - 0.5) * wide * 0.8;
            const tall = high - BOARD + 0.12 - Math.abs(i - (ribs.count - 1) / 2) * 0.03;
            put(new BoxGeometry(0.035, tall, 0.05), ribs.colour, [at, BOARD + tall / 2, 0.015]);
        }
    }
    if (balcony) {
        const floor = BOARD + 0.05;
        put(new BoxGeometry(wide * 0.8, 0.025, 0.13), trim, [x, floor, 0.065]);
        addRailing(put, IRON, [x, floor + 0.01, 0.12], wide * 0.8);
        for (const side of [-1, 1]) {
            for (const rise of [0.03, 0.11]) {
                const end = [x + side * wide * 0.4, floor + rise, 0.065] as const;
                put(new BoxGeometry(0.012, 0.013, 0.12), IRON, end);
            }
        }
    }
}

export function addShops(pieces: Pieces, { from, to, depth, shops }: ShopRow): void {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dz);
    const put = pieces.group(from[0], from[1], 1, { turn: Math.atan2(-dz, dx) });
    const total = shops.reduce((sum, { width }) => sum + width, 0);
    let walked = 0;
    for (const shop of shops) {
        const wide = (shop.width / total) * length;
        addShop({ put, x: walked + wide / 2, wide, depth }, shop);
        walked += wide;
    }
}

// The ground a row stands on, with its door frames.
export function shopsFootprint({ from, to, depth }: ShopRow): Flat {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dz);
    const at = ([x, z]: readonly [number, number], out: number) => [
        x - (dz / length) * out,
        z + (dx / length) * out,
    ];
    return [at(from, 0.04), at(to, 0.04), at(to, -depth), at(from, -depth)].flat();
}

// What hangs out over the pavement, above everybody's head.
export const shopsOverhang = (row: ShopRow): Flat => shopsFootprint({ ...row, depth: -0.18 });

// A low hip roof of clay tiles over an upright rectangle, a little wider than its walls.
export function addTileHip(
    put: Put,
    [west, east, north, south]: readonly [number, number, number, number],
    eaves: number,
    rise: number,
): void {
    const [wide, deep] = [east - west + 0.08, south - north + 0.08];
    const at = [(west + east) / 2, eaves + rise / 2, (north + south) / 2] as const;
    put(slopes(wide, rise, deep, 0.24), TILE, at);
    put(new BoxGeometry(wide, 0.022, deep), CREAM, [at[0], eaves, at[2]]);
}
