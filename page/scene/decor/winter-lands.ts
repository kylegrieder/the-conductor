import { CylinderGeometry, Group, IcosahedronGeometry, TorusGeometry, type Object3D } from 'three';

import { WALL } from '../architecture';
import { HORSESHOE, PIONEER, SHOOTING, WESTWARD_HO } from '../frontierland';
import { HOUSE as BOATHOUSE } from '../jungle-cruise';
import { HOUSES } from '../new-orleans';
import { around } from '../pieces';
import { addTimber, type Point } from '../timber';
import { MICKEYS } from '../toontown-houses';
import {
    createDecor,
    FIR,
    GOLD,
    MIXED,
    placeIn,
    RED,
    WARM,
    type Decor,
    type Frame,
    type Site,
} from './kit';
import { MICKEYS_TREE, MINNIES_TREE } from './places';

type Spot = readonly [x: number, z: number];

// The front of a wall between two corners, facing out, from the first corner.
export const frontOf = ([ax, az]: Spot, [bx, bz]: Spot): Frame & { readonly long: number } => ({
    x: ax,
    z: az,
    turn: Math.atan2(-(bz - az), bx - ax),
    long: Math.hypot(bx - ax, bz - az),
});

// Swags of even length along a line, which meet at bows.
function festoon(
    { swag }: Decor,
    place: (at: Point) => Point,
    [from, to]: readonly [Point, Point],
    options: Parameters<Decor['swag']>[3] = {},
): void {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const count = Math.max(1, Math.round(long / 0.6));
    const at = (share: number): Point =>
        place([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, from[2]]);
    for (let i = 0; i < count; i++)
        swag(at(i / count), at((i + 1) / count), 0.045, { thick: 0.032, ...options });
}

function addFrontierland(decor: Decor): void {
    const pioneer = placeIn(PIONEER);
    festoon(decor, pioneer, [
        [-1.12, 0.41, 0.25],
        [1.48, 0.41, 0.25],
    ]);
    for (const [frame, foot, peak, half, out] of [
        [PIONEER, 0.83, 1.06, 0.58, 0.085],
        [WESTWARD_HO, 0.48, 0.69, 0.38, 0.42],
    ] as const) {
        const place = placeIn(frame);
        for (const side of [-1, 1])
            decor.swag(place([side * half, foot, out]), place([0, peak, out]), 0.03, {
                thick: 0.03,
            });
    }
    festoon(decor, placeIn(WESTWARD_HO), [
        [-0.38, 0.34, 0.54],
        [0.38, 0.34, 0.54],
    ]);
    festoon(decor, placeIn(SHOOTING), [
        [-0.5, 0.46, 0.5],
        [0.5, 0.46, 0.5],
    ]);
    for (const [from, to] of HORSESHOE) {
        const front = frontOf(from, to);
        festoon(decor, placeIn(front), [
            [0, 0.43, 0.25],
            [front.long, 0.43, 0.25],
        ]);
    }
}

const CARNIVAL = ['#7a4bb0', '#d9a92e', '#3f9a5a'] as const;
// Garlands of purple, green and gold on the iron galleries, with red flowers at the bows.
function addNewOrleans(decor: Decor): void {
    for (const { from, to, fronts } of HOUSES) {
        const front = frontOf(from, to);
        const total = fronts.reduce((sum, { width }) => sum + width, 0);
        let along = 0;
        for (const { width, gallery, pattern } of fronts) {
            const wide = (width / total) * front.long;
            // Some balconies stand out from the wall, and others are only painted on it
            const out = gallery ? 0.235 : 0.04;
            if (gallery || pattern === WALL.lace)
                festoon(
                    decor,
                    placeIn(front),
                    [
                        [along + wide * 0.06, 0.6, out],
                        [along + wide * 0.94, 0.6, out],
                    ],
                    { bulbs: CARNIVAL, bows: '#a8324a' },
                );
            along += wide;
        }
    }
}

// A bare mast on the roof of the boathouse, hung with whatever the traders had to spare.
function addAdventureland({ put, bulb }: Decor): void {
    const place = placeIn(BOATHOUSE);
    const [x, base, z] = [1.36, 0.6, -0.5];
    put(new CylinderGeometry(0.014, 0.02, 1, 5), '#6b5640', place([x, base + 0.5, z]));
    const cargo = ['#e8b52c', RED, '#e9e2d0', '#3f8a4a', '#e8742e'];
    for (let i = 0; i < 46; i++) {
        const up = i / 46;
        const reach = 0.27 * (1 - up) + 0.03;
        const angle = i * 2.39996;
        const y = base + 0.18 + up * 0.76;
        const tip = place([x + Math.sin(angle) * reach, y, z + Math.cos(angle) * reach]);
        if (i % 3 === 0) addTimber(put, '#4f6b3a', place([x, y + 0.03, z]), tip, 0.03);
        put(new IcosahedronGeometry(0.03, 0), cargo[i % 5] ?? RED, tip);
        if (i % 4 === 0) bulb(tip, '#ffb45a', 1.1);
    }
    const wheel = place([x, base + 1.03, z]);
    put(new TorusGeometry(0.05, 0.01, 4, 10), '#7a5236', wheel);
    bulb(wheel, WARM, 1.4);
}

const TOYS = ['#d8332c', '#2f6fd0', '#f2c02c'] as const;
function addToontown(decor: Decor): void {
    const front = placeIn(MICKEYS);
    const mickeys = (at: Point) =>
        front([at[0] * MICKEYS.scale, at[1] * MICKEYS.scale, at[2] * MICKEYS.scale]);
    for (const side of [-1, 1]) {
        const foot: Point = [side * 0.54, 0.46, 0.25];
        decor.swag(mickeys(foot), mickeys([0, 1.3, 0.25]), 0.02, { bulbs: TOYS, thick: 0.05 });
        const eaves: Point = [side * 1.2, 0.5, -0.12];
        decor.swag(mickeys(foot), mickeys(eaves), 0.05, { bulbs: TOYS, thick: 0.045 });
    }
    for (let i = 0; i < 16; i++) {
        const share = (i % 8) / 8 + 0.06;
        const side = i < 8 ? -1 : 1;
        const at = mickeys([side * 0.54 * (1 - share), 0.44 + 0.84 * share, 0.285]);
        decor.put(new IcosahedronGeometry(0.03, 0), TOYS[i % 3] ?? RED, at);
    }
    const { x, z, radius } = MICKEYS_TREE;
    decor.tree([x, 0, z], { tall: 0.42, wide: radius, balls: TOYS });
    const pinks = ['#ef6fa8', '#f6a8c8', '#e0408a'];
    const { x: mx, z: mz, radius: wide } = MINNIES_TREE;
    decor.tree([mx, 0, mz], { tall: 0.56, wide, balls: pinks, bulbs: pinks });
}

// Garlands of whitewalled tyres, and a great ring of them round the window of the fire station.
function addFireStation(decor: Decor, frame: Frame): void {
    const place = placeIn(frame);
    const { put, bulb, bow } = decor;
    around(26, (angle, i) => {
        const at = place([Math.sin(angle) * 0.21, 0.82 + Math.cos(angle) * 0.21, 0.53]);
        put(new IcosahedronGeometry(0.036, 0), i % 2 ? '#d9d6c4' : '#26352a', at);
        bulb(at, MIXED[i % 4] ?? WARM, 0.8);
    });
    bow(place([0, 1.06, 0.54]), 0.05);
    for (const [from, to, y, out] of [
        [-0.72, -0.52, 0.76, 0.48],
        [-0.52, -0.32, 0.76, 0.48],
        [0.32, 0.52, 0.76, 0.48],
        [0.52, 0.72, 0.76, 0.48],
        [-0.25, 0, 0.37, 0.545],
        [0, 0.25, 0.37, 0.545],
    ] as const) {
        const [a, b] = [place([from, y, out]), place([to, y, out])];
        decor.swag(a, b, 0.05, { bulbs: MIXED, colour: '#26352a' });
        for (const share of [0.2, 0.4, 0.6, 0.8]) {
            const x = from + (to - from) * share;
            const at = place([x, y - 0.2 * share * (1 - share), out + 0.012]);
            put(new IcosahedronGeometry(0.02, 0), '#d9d6c4', at);
        }
    }
}

function addTyreTower({ put, bulb }: Decor, frame: Frame): void {
    const place = placeIn(frame);
    for (const i of [1, 3, 5, 7, 9, 11]) {
        const [lean, y, radius] = [i * 0.022, 0.13 + i * 0.12, 0.215 - i * 0.004];
        put(new TorusGeometry(radius, 0.026, 4, 14).rotateX(Math.PI / 2), FIR, place([lean, y, 0]));
        around(14, (angle, k) => {
            const at = place([
                lean + Math.sin(angle) * radius * 1.1,
                y,
                Math.cos(angle) * radius * 1.1,
            ]);
            bulb(at, ['#ff3b30', '#35d05a', '#ffb02e'][k % 3] ?? WARM, 0.9);
        });
    }
}

// The wreath on the tower faces the circle, on the same side as the doors.
const CARTHAY = { x: 0.5, z: 18.85, turn: -Math.PI * 0.75 } as const;
function addCarthay(decor: Decor): void {
    const at = placeIn(CARTHAY)([0, 1.62, 0.42]);
    decor.wreath(at, 0.17, CARTHAY.turn);
    const ring = placeIn(CARTHAY);
    around(16, (angle, i) => {
        const bulb = ring([Math.sin(angle) * 0.15, 1.62 + Math.cos(angle) * 0.15, 0.47]);
        decor.bulb(bulb, [WARM, RED, GOLD][i % 3] ?? WARM, 1);
    });
}

export function dressLands(site: Site): Object3D {
    const north = createDecor(site, 31);
    addFrontierland(north);
    addNewOrleans(north);
    addAdventureland(north);
    addToontown(north);
    const south = createDecor(site, 32);
    for (const prop of site.map.props) {
        if (prop.kind === 'courthouse') addFireStation(south, prop);
        if (prop.kind === 'tirestack') addTyreTower(south, prop);
    }
    addCarthay(south);
    return new Group().add(north.build(), south.build());
}
