import {
    BoxGeometry,
    CircleGeometry,
    ConeGeometry,
    CylinderGeometry,
    Group,
    SphereGeometry,
    type Object3D,
} from 'three';

import { LAMPS as BUENA_LAMPS } from '../buena-furniture';
import { around } from '../pieces';
import type { Point } from '../timber';
import { hauntLands } from './halloween-lands';
import { createDecor, type Decor, type Site } from './kit';
import { BUNTING_ALONG, buntingAt, facesGuests, TOWN_TREE } from './places';
import { alongEdges, eavesOf, roofsIn, type Region } from './surfaces';

const [ORANGE, YELLOW, WINE, BLACK] = ['#e2611b', '#f2b21b', '#7a1f1c', '#16161c'];
const MAIN_STREET: Region = [
    [-4.4, 0.45, -27.8],
    [4.6, 4, -10.2],
];

// The great pumpkin with a pair of round ears, in a bed of small ones.
function addGreatPumpkin({ put, pumpkin }: Decor): void {
    const { x, z, radius } = TOWN_TREE;
    put(new CylinderGeometry(radius, radius, 0.06, 20), '#cfc8ba', [x, 0.03, z]);
    around(16, (angle, i) => {
        const out = radius * 0.78;
        const at: Point = [x + Math.sin(angle) * out, 0.06, z + Math.cos(angle) * out];
        if (i % 2) pumpkin(at, 0.045, angle, false);
        else put(new ConeGeometry(0.06, 0.07, 6), '#f2a900', [at[0], 0.09, at[2]]);
    });
    // Facing the station, where guests come in
    pumpkin([x, 0.08, z], 0.25);
    for (const side of [-1, 1]) {
        const ear = new SphereGeometry(0.115, 12, 8).scale(1, 1, 0.45);
        put(ear, ORANGE, [x + side * 0.21, 0.55, z]);
    }
}

// Half-round fans of cloth, hung below the cornices of Main Street.
function addBunting({ put, bulb }: Decor, { sources }: Site): void {
    const eaves = eavesOf(roofsIn(sources, MAIN_STREET), 0.08);
    for (const { x, y, z } of alongEdges(eaves, 0.14))
        if (facesGuests(x, z)) bulb([x, y + 0.01, z], '#ffb35a', 0.5);
    for (const side of ['west', 'east'] as const) {
        const outward = side === 'west' ? 1 : -1;
        for (const along of BUNTING_ALONG) {
            const wall = buntingAt(side, along);
            if (wall === undefined) continue;
            [0.12, 0.085, 0.05].forEach((size, i) => {
                const fan = new CircleGeometry(size, 9, Math.PI, Math.PI);
                const colour = [ORANGE, YELLOW, WINE][i] ?? ORANGE;
                put(fan, colour, [wall + outward * i * 0.004, 0.62, along], (piece) => {
                    piece.rotation.y = (outward * Math.PI) / 2;
                });
            });
        }
    }
}

function addBat({ put }: Decor, [x, y, z]: Point, size: number): void {
    put(new SphereGeometry(size * 0.16, 6, 4), BLACK, [x, y, z]);
    for (const side of [-1, 1]) {
        const wing = new BoxGeometry(size * 0.5, size * 0.16, 0.012);
        put(wing, BLACK, [x + side * size * 0.27, y + size * 0.06, z], (piece) => {
            piece.rotation.z = side * 0.35;
        });
    }
}

// A pale moon over the gate of California Adventure, with a sack of a figure before it.
function addMarquee(decor: Decor): void {
    const { put, pumpkin, bulb } = decor;
    const [x, y, z] = [0.15, 0.95, 3.8];
    const moon = new CylinderGeometry(0.32, 0.32, 0.02, 24).rotateX(Math.PI / 2);
    put(moon, '#dfe6ee', [x, y, z + 0.06]);
    around(16, (angle) =>
        bulb([x + Math.sin(angle) * 0.32, y + Math.cos(angle) * 0.32, z], '#a9c4ff', 1.1),
    );
    put(new SphereGeometry(0.17, 10, 7).scale(1, 1.2, 0.6), '#5d7a3a', [x, 0.74, z - 0.05]);
    put(new ConeGeometry(0.09, 0.2, 8), '#5d7a3a', [x + 0.03, 1, z - 0.05]);
    // Two eyes and a crooked mouth, for guests who come from the Esplanade
    for (const [across, up, wide] of [
        [-0.06, 0.84, 0.06],
        [0.07, 0.84, 0.06],
        [0, 0.73, 0.17],
    ] as const) {
        put(new BoxGeometry(wide, 0.045, 0.03), BLACK, [x + across, up, z - 0.15]);
    }
    for (const side of [-1, 1]) {
        put(
            new BoxGeometry(0.26, 0.07, 0.07),
            '#5d7a3a',
            [x + side * 0.24, 0.84, z - 0.05],
            (arm) => {
                arm.rotation.z = side * 0.6;
            },
        );
        for (let i = 0; i < 6; i++) {
            put(
                new BoxGeometry(0.2, 0.025, 0.025),
                BLACK,
                [x + side * (0.35 + i * 0.17), 0.5, z],
                (vine) => {
                    vine.rotation.z = i % 2 ? 0.7 : -0.7;
                },
            );
        }
    }
    for (const out of [-0.9, -0.55, 0.55, 0.9]) pumpkin([x + out, 0.47, z - 0.1], 0.08, Math.PI);
    [0.45, 0.62, 0.8, 0.98, 1.2].forEach((out, i) =>
        addBat(decor, [x + out, 0.95 + i * 0.07, z], 0.15),
    );
}

function addCarsLand({ map }: Site, { put, bulb }: Decor): void {
    for (const { kind, x, z, turn } of map.props) {
        if (kind !== 'cone') continue;
        const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
        for (const side of [-1, 1]) {
            const at: Point = [
                x + sin * 0.225 + cos * side * 0.07,
                0.42,
                z + cos * 0.225 - sin * side * 0.07,
            ];
            put(new BoxGeometry(0.05, 0.05, 0.05), BLACK, at);
            bulb(at, ORANGE, 1.6);
        }
    }
}

function addBuenaVista(decor: Decor): void {
    BUENA_LAMPS.forEach(([x, z], i) => {
        decor.put(new BoxGeometry(0.075, 0.2, 0.01), '#5b2a86', [x + 0.06, 0.33, z]);
        if (i % 2) addBat(decor, [x, 0.72, z], 0.13);
    });
}

export function dressForHalloween(site: Site): Object3D {
    const decor = createDecor(site, 21);
    addGreatPumpkin(decor);
    addBunting(decor, site);
    addMarquee(decor);
    addCarsLand(site, decor);
    addBuenaVista(decor);
    return new Group().add(decor.build(), hauntLands(site));
}
