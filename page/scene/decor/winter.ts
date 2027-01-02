import { CylinderGeometry, Group, OctahedronGeometry, type Object3D } from 'three';

import { createBreather } from '../breather';
import { LAMPS as BUENA_LAMPS, PLANTER } from '../buena-furniture';
import { PLANTERS } from '../downtown-furniture';
import { around } from '../pieces';
import { ROUTE_66 } from '../route-66';
import type { Point } from '../timber';
import { createDecor, FIR, GOLD, MIXED, RED, SILVER, WARM, type Decor, type Site } from './kit';
import {
    DOWNTOWN_TREE,
    facesGuests,
    GARLANDS,
    onRoute66,
    POINSETTIAS,
    STREET,
    TOWN_TREE,
} from './places';
import { createSnowfall } from './snowfall';
import { alongEdges, eavesOf, roofsIn, type Region } from './surfaces';
import { dressLands } from './winter-lands';

const CASTLE: Region = [
    [-4.5, 0.5, -44.5],
    [5.5, 7, -39.2],
];
const MAIN_STREET: Region = [
    [-4.4, 0.45, -27.8],
    [4.6, 4, -10.2],
];
const GATES: Region = [
    [-6.2, 0.4, -8.4],
    [6.2, 1.2, -5],
];
// The battlements that are wreathed: where, how far out, how high, and from which angle to which.
const ROUND_TOWERS = [
    [-0.16, -40.21, 0.26, 1.27, -1.5, 1.5],
    [0.96, -40.21, 0.26, 1.27, -1.5, 1.5],
    [1.52, -40.5, 0.3, 1.2, -1.5, 1.5],
    [0.74, -40.99, 0.24, 2.4, -Math.PI, Math.PI],
    [0.74, -40.99, 0.2, 2.88, -Math.PI, Math.PI],
] as const;
const ICE = '#a9c8ff';
const GIFTS = [
    [RED, GOLD],
    ['#1f7f8f', GOLD],
    [GOLD, RED],
    ['#f3ead8', RED],
] as const;

function addTownTree({ tree, gift, put, random }: Decor): void {
    const { x, z, radius } = TOWN_TREE;
    put(new CylinderGeometry(radius, radius, 0.05, 20), '#cfc8ba', [x, 0.025, z]);
    put(new CylinderGeometry(radius * 0.92, radius * 0.92, 0.02, 20), '#6b3f2a', [x, 0.055, z]);
    around(9, (angle, i) => {
        const [colour, ribbon] = GIFTS[i % GIFTS.length] ?? GIFTS[0];
        const out = radius * 0.62;
        const at: Point = [x + Math.sin(angle) * out, 0.06, z + Math.cos(angle) * out];
        gift(at, 0.09 + random() * 0.05, colour, ribbon);
    });
    tree([x, 0.2, z], { tall: 2.35, wide: 0.4 });
}

function addPoinsettias({ put }: Decor): void {
    around(18, (angle, i) => {
        const { x, z, radius } = POINSETTIAS;
        const out = radius - (i % 2) * 0.09;
        const at: Point = [x + Math.sin(angle) * out, 0.05, z + Math.cos(angle) * out];
        put(new CylinderGeometry(0.05, 0.065, 0.06, 5), i % 3 ? '#c01820' : '#a3141c', at);
    });
}

function addMainStreet(decor: Decor, { sources }: Site): void {
    const eaves = eavesOf(roofsIn(sources, MAIN_STREET), 0.08);
    for (const { x, y, z } of alongEdges(eaves, 0.11))
        if (facesGuests(x, z)) decor.bulb([x, y + 0.01, z], WARM, 0.5);
    for (const z of STREET.swags) {
        const [west, east]: [Point, Point] = [
            [STREET.west, 0.98, z],
            [STREET.east, 0.98, z],
        ];
        decor.swag(west, east, 0.16, { bulbs: [...MIXED, WARM], thick: 0.045 });
        decor.wreath([(STREET.west + STREET.east) / 2, 0.76, z + 0.02], 0.075, 0);
    }
}

const JEWELS = [SILVER, '#3f6fc4', GOLD, '#7a3f9c', RED] as const;
// Ropes of greenery hung with baubles, and a great wreath over the gate.
function addGarlands(decor: Decor): void {
    const rope = (from: Point, to: Point, sag: number) => {
        decor.swag(from, to, sag, { bulbs: [WARM, ICE], thick: 0.032, bows: false });
        const count = Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / 0.045);
        for (let i = 1; i < count; i++) {
            const share = i / count;
            const [x, , z] = from.map((start, j) => start + ((to[j] ?? start) - start) * share);
            const y = from[1] - sag * 4 * share * (1 - share) + (i % 2 ? 0.014 : -0.014);
            const bauble = new OctahedronGeometry(0.018);
            decor.put(bauble, JEWELS[i % JEWELS.length] ?? RED, [x ?? 0, y, (z ?? 0) + 0.02]);
        }
    };
    for (const [x, z, radius, y, from, to] of ROUND_TOWERS) {
        const steps = Math.round((to - from) / 1.05);
        const at = (i: number): Point => {
            const angle = from + ((to - from) * i) / steps;
            return [x + Math.sin(angle) * radius, y, z + Math.cos(angle) * radius];
        };
        for (let i = 0; i < steps; i++) rope(at(i), at(i + 1), 0.05);
    }
    for (const side of [-1, 1]) {
        rope([0.4 + side * 0.36, 1.3, -40.02], [0.4 + side * 0.12, 1.28, -40.02], 0.05);
        rope([0.4 + side * 0.33, 1.6, -40.28], [0.4 + side * 0.1, 1.6, -40.28], 0.05);
    }
    decor.wreath([0.4, 1.27, -40], 0.12, 0);
    around(14, (angle, i) => {
        const at: Point = [0.4 + Math.sin(angle) * 0.12, 1.27 + Math.cos(angle) * 0.12, -39.96];
        decor.put(new OctahedronGeometry(0.024), JEWELS[i % JEWELS.length] ?? RED, at);
    });
}

function addCastle(decor: Decor, { sources }: Site): void {
    addGarlands(decor);
    // Steep enough for its spires, but not for the gilded finials on top of them.
    const roofs = roofsIn(sources, CASTLE, 0.15);
    decor.snow(roofs);
    const eaves = eavesOf(roofs, 0.04);
    for (const { x, y, z } of alongEdges(eaves, 0.08)) {
        const long = 0.05 + decor.random() * 0.13;
        const icicle = new CylinderGeometry(0.009, 0.001, long, 3, 1, true);
        decor.put(icicle, '#cfe3f2', [x, y - long / 2, z]);
        decor.bulb(
            [x, y - long * decor.random(), z],
            decor.random() < 0.12 ? '#ffd6ea' : ICE,
            0.55,
        );
    }
}

function addEntrance(decor: Decor, { sources }: Site): void {
    const roofs = roofsIn(sources, GATES, 0.24, 'either');
    decor.snow(roofs, 0.01, 0);
    for (const { x, y, z } of alongEdges(eavesOf(roofs, 0.15), 0.2))
        decor.bulb([x, y + 0.03, z], '#dff4ff', 0.7);
}

function addBuenaVista(decor: Decor): void {
    const { x, z } = PLANTER;
    decor.tree([x, 0.12, z], {
        tall: 1.95,
        wide: 0.33,
        balls: [RED, '#f4f1ea', '#2f8fb0', SILVER],
        bulbs: ['#ffae3b', '#ff6a3b', '#3fd06a', WARM],
        spiral: SILVER,
    });
    BUENA_LAMPS.forEach(([lampX, lampZ]) => {
        const wrap = new CylinderGeometry(0.03, 0.036, 0.3, 6);
        decor.put(wrap, FIR, [lampX, 0.24, lampZ]);
        decor.bow([lampX, 0.42, lampZ], 0.045);
        around(5, (angle, i) => {
            const at: Point = [
                lampX + Math.sin(angle) * 0.045,
                0.12 + i * 0.06,
                lampZ + Math.cos(angle) * 0.045,
            ];
            decor.bulb(at, WARM, 0.8);
        });
    });
}

function addRoute66(decor: Decor): void {
    const [[x0, z0], [x1, z1]] = ROUTE_66;
    const turn = Math.atan2(x1 - x0, z1 - z0);
    for (const { along, posts } of GARLANDS) {
        const [[ax, az], [bx, bz]] = posts;
        for (const [x, z] of posts)
            decor.put(new CylinderGeometry(0.014, 0.018, 0.98, 5), '#5b4a3c', [x, 0.49, z]);
        decor.swag([ax, 0.96, az], [bx, 0.96, bz], 0.17, { bulbs: MIXED, thick: 0.045 });
        const [x, z] = onRoute66(along, 0);
        decor.wreath([x, 0.74, z], 0.085, turn, '#26262a');
    }
}

const [TREES, FROST] = [['#dfe9e6', FIR, '#c99a2e', '#a32630'], '#eef6ff'];

function addDowntown(decor: Decor): void {
    const { x, z } = DOWNTOWN_TREE;
    const colours = ['#a9e4dc', '#d9e65a', '#d8474f', '#f2a7c3'];
    decor.put(new CylinderGeometry(0.52, 0.55, 0.06, 4).rotateY(Math.PI / 4), '#a9e4dc', [
        x,
        0.03,
        z,
    ]);
    around(8, (angle, i) => {
        const at: Point = [x + Math.sin(angle) * 0.34, 0.06, z + Math.cos(angle) * 0.34];
        decor.gift(at, 0.13, colours[i % 4] ?? RED, '#ffffff');
    });
    decor.tree([x, 0.15, z], {
        tall: 1.45,
        wide: 0.28,
        colour: '#263f2c',
        balls: ['#f6f3ee', '#ef9fc0', '#7fcf8f', '#6fb1e0'],
        bulbs: [FROST, WARM],
        star: SILVER,
    });
    PLANTERS.forEach(([px, pz], i) => {
        const colour = TREES[i % TREES.length] ?? FIR;
        decor.tree([px, 0.1, pz], { tall: 0.42, wide: 0.1, colour, bulbs: [FROST], star: FROST });
    });
}

// Built a piece at a time, because the park is already moving by now.
export async function dressForWinter(site: Site): Promise<Object3D> {
    const breathe = createBreather();
    const group = new Group();
    const stages: readonly (readonly ((decor: Decor, site: Site) => void)[])[] = [
        [addTownTree, addPoinsettias, addEntrance],
        [addMainStreet],
        [addCastle],
        [addBuenaVista, addRoute66, addDowntown],
    ];
    for (const [i, stage] of stages.entries()) {
        const decor = createDecor(site, i + 1);
        for (const add of stage) {
            add(decor, site);
            await breathe();
        }
        group.add(decor.build());
        await breathe();
    }
    return group.add(dressLands(site), createSnowfall(site.uniforms));
}
