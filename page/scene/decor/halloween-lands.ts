import {
    ConeGeometry,
    CylinderGeometry,
    Group,
    IcosahedronGeometry,
    Plane,
    TorusGeometry,
    Vector2,
    type Object3D,
} from 'three';

import { PLANTER } from '../buena-furniture';
import { contains, points } from '../outline';
import { around } from '../pieces';
import { addTimber, type Point } from '../timber';
import { createDecor, placeIn, type Decor, type Frame, type Site } from './kit';
import { GARLANDS } from './places';
import { roofsIn, type Region } from './surfaces';

const [BLACK, STONE] = ['#16161c', '#6d7076'];

// The oak by the way into Frontierland, whose leaves turn orange for the season.
const OAK = { x: -7.9, z: -33.2 } as const;
function addHalloweenTree({ put, bulb, pumpkin, random }: Decor, { map }: Site): void {
    const away = ({ x, y }: { readonly x: number; readonly y: number }) =>
        Math.hypot(x - OAK.x, y - OAK.z);
    const [tree] = [...points(map.trees)].sort((a, b) => away(a) - away(b));
    if (!tree) return;
    const { x, y: z } = tree;
    put(new CylinderGeometry(0.05, 0.08, 0.6, 7), '#4a382c', [x, 0.3, z]);
    const leaves = ['#d8581c', '#e0641a', '#c4471a', '#e8822a'];
    for (let i = 0; i < 64; i++) {
        const up = (i + 0.5) / 64;
        const reach = (0.34 + random() * 0.24) * Math.sin((0.24 + up * 0.68) * Math.PI);
        const angle = i * 2.39996;
        const at: Point = [
            x + Math.sin(angle) * reach,
            0.24 + up * 1.04,
            z + Math.cos(angle) * reach,
        ];
        const tuft = new IcosahedronGeometry(0.13 + random() * 0.08, 0);
        put(tuft, leaves[Math.floor(random() * 4)] ?? STONE, at, (leaf) => {
            leaf.rotation.set(i, i * 2, 0);
        });
    }
    // Enough to hide the green tree that grows here all year
    put(new IcosahedronGeometry(0.46, 1).scale(1, 1.15, 1), '#b8431a', [x, 0.76, z]);
    for (let i = 0; i < 190; i++) {
        const up = random();
        const reach = 0.12 + 0.56 * Math.sin((0.15 + up * 0.75) * Math.PI);
        const angle = i * 2.39996;
        const at: Point = [
            x + Math.sin(angle) * reach,
            0.35 + up * 1.1,
            z + Math.cos(angle) * reach,
        ];
        bulb(at, i % 5 ? '#ff5a14' : '#ffb02e', 0.9);
    }
    around(7, (angle, i) =>
        pumpkin(
            [x + Math.sin(angle) * 0.6, 0.5 + (i % 3) * 0.16, z + Math.cos(angle) * 0.6],
            0.05,
            angle,
        ),
    );
}

// A headless rider on a rearing horse, holding a pumpkin up where his head should be.
function addHorseman({ put, pumpkin, bulb }: Decor): void {
    const { x, z, radius } = PLANTER;
    const frame = { x, z, turn: Math.PI * 0.85 };
    // High enough for the straw under him to cover the statue that stands here all year
    const place = ([ax, y, az]: Point) => placeIn(frame)([ax, y + 0.24, az]);
    const limb = (colour: string, from: Point, to: Point, thick: number) =>
        addTimber(put, colour, place(from), place(to), thick);
    put(new CylinderGeometry(radius * 0.45, radius * 0.95, 0.35, 12), '#c39a52', [x, 0.235, z]);
    for (const side of [-1, 1]) bulb(place([side * 0.2, 0.2, 0.12]), '#ff9a3c', 1.6);
    limb(STONE, [0, 0.42, -0.1], [0, 0.63, 0.07], 0.14);
    limb(STONE, [0, 0.62, 0.05], [0, 0.82, 0.13], 0.085);
    limb('#5c5f66', [0, 0.64, 0], [0, 0.86, 0.08], 0.03);
    limb(STONE, [0, 0.82, 0.11], [0, 0.75, 0.24], 0.058);
    limb('#5c5f66', [0, 0.44, -0.15], [0, 0.24, -0.24], 0.045);
    for (const side of [-1, 1]) {
        limb(STONE, [side * 0.05, 0.42, -0.09], [side * 0.05, 0.3, -0.13], 0.06);
        limb(STONE, [side * 0.05, 0.3, -0.13], [side * 0.05, 0.18, -0.08], 0.036);
        limb(STONE, [side * 0.045, 0.6, 0.09], [side * 0.045, 0.6 + side * 0.03, 0.23], 0.042);
        limb(STONE, [side * 0.045, 0.6 + side * 0.03, 0.23], [side * 0.045, 0.48, 0.25], 0.03);
        limb(BLACK, [side * 0.07, 0.62, -0.02], [side * 0.085, 0.44, 0], 0.04);
    }
    limb(BLACK, [0, 0.6, -0.04], [0, 0.82, -0.08], 0.095);
    put(new ConeGeometry(0.1, 0.3, 7), BLACK, place([0, 0.62, -0.13]));
    limb(BLACK, [-0.04, 0.8, -0.07], [-0.08, 0.98, -0.02], 0.038);
    pumpkin(place([-0.08, 0.97, -0.02]), 0.065, frame.turn);
    bulb(place([-0.08, 1.02, -0.02]), '#ff8a2a', 2);
}

function addBat({ put }: Decor, at: Point, size: number, turn: number): void {
    const place = placeIn({ x: at[0], z: at[2], turn });
    put(new IcosahedronGeometry(size * 0.16, 0), BLACK, at);
    for (const side of [-1, 1]) {
        const elbow = place([side * size * 0.28, at[1] + size * 0.16, 0]);
        addTimber(put, BLACK, at, elbow, 0.01, size * 0.16);
        addTimber(put, BLACK, elbow, place([side * size * 0.55, at[1], 0]), 0.01, size * 0.11);
    }
}

// Flocks that pour out of the belfry of Carthay Circle on two sides.
function addBelfryBats(decor: Decor): void {
    for (const [turn, base] of [
        [-Math.PI * 0.75, 2.85],
        [-Math.PI * 0.42, 2.6],
    ] as const) {
        const place = placeIn({ x: 0.5, z: 18.85, turn });
        for (let i = 0; i < 9; i++) {
            const out = 0.36 + i * 0.035;
            const at = place([Math.sin(i * 2.4) * 0.12, base + ((i * 5) % 9) * 0.05, out]);
            addBat(decor, at, 0.13 + (i % 3) * 0.03, turn + (i % 4) * 0.4);
        }
    }
}

// Webs of old cable, strung from one side of Route 66 to the other.
function addWebs({ put, bulb }: Decor): void {
    GARLANDS.forEach(({ posts: [[ax, az], [bx, bz]] }, i) => {
        for (const [x, z] of [
            [ax, az],
            [bx, bz],
        ] as const)
            put(new CylinderGeometry(0.014, 0.018, 0.98, 5), '#5b4a3c', [x, 0.49, z]);
        if (i === GARLANDS.length - 1) return;
        const at = (share: number, y: number): Point => [
            ax + (bx - ax) * share,
            y,
            az + (bz - az) * share,
        ];
        const middle = 0.4 + (i % 3) * 0.1;
        const ends = [
            at(0, 0.96),
            at(0.5, 0.97),
            at(1, 0.96),
            at(1, 0.66),
            at(0.5, 0.62),
            at(0, 0.66),
        ];
        const spoke = (end: Point, share: number): Point => {
            const [mx, my, mz] = at(middle, 0.8);
            return [
                mx + (end[0] - mx) * share,
                my + (end[1] - my) * share,
                mz + (end[2] - mz) * share,
            ];
        };
        ends.forEach((end, k) => {
            const next = ends[(k + 1) % ends.length] ?? end;
            addTimber(put, '#cfd0da', at(middle, 0.8), end, 0.008);
            for (const share of [0.25, 0.5, 0.75])
                addTimber(put, '#cfd0da', spoke(end, share), spoke(next, share), 0.006);
            bulb(spoke(end, 0.5), k % 2 ? '#8a4bff' : '#3fe08a', 0.9);
        });
    });
}

// A pair of glaring eyes over a row of pointed teeth, across the end of the street.
function addGrin({ put, bulb }: Decor): void {
    const last = GARLANDS.at(-1);
    if (!last) return;
    const [[ax, az], [bx, bz]] = last.posts;
    const turn = Math.atan2(-(bz - az), bx - ax) + Math.PI;
    const at = (share: number, y: number): Point => [
        ax + (bx - ax) * share,
        y,
        az + (bz - az) * share,
    ];
    addTimber(put, '#3a2d26', at(0, 0.9), at(1, 0.9), 0.012);
    for (const share of [0.41, 0.59]) {
        put(new TorusGeometry(0.07, 0.018, 5, 14), '#d8c23a', at(share, 1), (eye) => {
            eye.rotation.y = turn;
        });
        bulb(at(share, 1), '#c9ff4a', 2);
    }
    for (let i = 0; i < 9; i++) {
        const tooth = new ConeGeometry(0.055, 0.17, 4).rotateX(Math.PI);
        put(tooth, '#a8242a', at(0.22 + i * 0.083, 0.81), (cloth) => {
            cloth.rotation.y = turn;
            cloth.scale.z = 0.25;
        });
    }
}

function addTyreTower({ pumpkin }: Decor, frame: Frame): void {
    const place = placeIn(frame);
    for (const i of [2, 6, 10]) {
        around(6, (angle) => {
            const out = 0.235 - i * 0.004;
            const lean = i * 0.022;
            const at = place([
                lean + Math.sin(angle) * out,
                0.05 + i * 0.12,
                Math.cos(angle) * out,
            ]);
            pumpkin(at, 0.045, frame.turn + angle, angle < 0.1);
        });
    }
}

// The middles of the four roofs over the turnstiles of Disneyland.
const TURNSTILES = [
    [-2.85, -6.6],
    [-0.85, -5.55],
    [1.5, -5.55],
    [3.5, -6.55],
] as const;
export const entranceHeads = (sources: readonly Object3D[]): readonly Point[] =>
    TURNSTILES.flatMap(([x, z]) => {
        const near: Region = [
            [x - 0.4, 0.3, z - 0.4],
            [x + 0.4, 1.2, z + 0.4],
        ];
        const tops = roofsIn(sources, near, 0.24, 'either')
            .filter((roof) =>
                contains(
                    roof.map((corner) => new Vector2(corner.x, corner.z)),
                    x,
                    z,
                ),
            )
            .map(([a, b, c]) => new Plane().setFromCoplanarPoints(a, b, c))
            .map(({ normal, constant }) => -(normal.x * x + normal.z * z + constant) / normal.y);
        return tops.length ? [[x, Math.max(...tops), z] as const] : [];
    });

// Pumpkins as big as the ticket windows, which face the guests coming from the Esplanade.
function addEntranceHeads({ pumpkin }: Decor, { sources }: Site): void {
    for (const [x, y, z] of entranceHeads(sources)) pumpkin([x, y - 0.02, z], 0.17, 0);
}

export function hauntLands(site: Site): Object3D {
    const north = createDecor(site, 51);
    addHalloweenTree(north, site);
    addEntranceHeads(north, site);
    const south = createDecor(site, 52);
    addHorseman(south);
    addBelfryBats(south);
    addWebs(south);
    addGrin(south);
    for (const prop of site.map.props) if (prop.kind === 'tirestack') addTyreTower(south, prop);
    return new Group().add(north.build(), south.build());
}
