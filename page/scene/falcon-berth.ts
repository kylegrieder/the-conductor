import {
    BoxGeometry,
    CatmullRomCurve3,
    CylinderGeometry,
    TorusGeometry,
    TubeGeometry,
    Vector3,
} from 'three';

import type { Flat } from '../map/types';
import { WALL as PATTERN } from './architecture';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { prism } from './shapes';
import { addFence, addPlanks, addTimber, alongLine, beside, spaced, type Line } from './timber';

type Spot = readonly [x: number, z: number];

const [WALL, PIPE, STEEL, RUST] = ['#a89e8c', '#77736c', '#4a4844', '#6b3f2c'];
const SKIRT = 0.76;
const TOWER_WALL = '#b8b2a4';
const [YELLOW, RIM, SILVER, DARK] = ['#b89b4a', '#55524c', '#9a9da0', '#24211e'];

// The ride's control tower beside the ship.
export const TOWER = { x: -22.6, z: -64.55, radius: 0.58 } as const;

// The curved front of the hangar, from the tower round to the rock behind the ship.
const HANGAR: readonly Spot[] = [
    [-22.36, -65.1],
    [-22.42, -65.45],
    [-22.32, -66.08],
    [-21.92, -66.72],
    [-21.5, -66.98],
    [-20.9, -67.06],
];
const HANGAR_TOP = 0.98;
// The open side of the berth, whose rail keeps guests from the ship.
const RAIL: readonly Spot[] = [
    [-18.95, -65.95],
    [-19.33, -65.95],
    [-19.44, -65.1],
    [-19.3, -64.42],
    [-19.62, -64.1],
    [-20.2, -64.2],
    [-21.25, -64.12],
    [-21.95, -64.4],
];

// The gallery beside the ship: it leaves the rock and ends on the big brown drum.
export const GALLERY = {
    line: [
        [-18.68, -66.5],
        [-18.42, -65.45],
        [-18.0, -64.42],
    ],
    width: 0.26,
    deck: 0.72,
} as const;

const at = (line: readonly Spot[], y: number): Line => line.map(([x, z]) => [x, y, z]);

function addTower(put: Put): void {
    const { radius } = TOWER;
    put(new CylinderGeometry(radius * 0.86, radius, 1.9, 22), TOWER_WALL, [0, 0.95, 0]);
    put(new CylinderGeometry(radius * 0.9, radius * 0.9, 0.1, 22), YELLOW, [0, 1.78, 0]);
    put(new CylinderGeometry(radius * 1.24, radius * 0.88, 0.2, 22), '#8f877a', [0, 1.98, 0]);
    put(new CylinderGeometry(radius * 1.26, radius * 1.26, 0.09, 22), RIM, [0, 2.12, 0]);
    put(new CylinderGeometry(radius * 0.7, radius * 1.18, 0.17, 22), SILVER, [0, 2.25, 0]);
    put(new CylinderGeometry(radius * 0.24, radius * 0.7, 0.1, 22), SILVER, [0, 2.38, 0]);
    put(new CylinderGeometry(0.02, 0.03, 0.34, 5), RIM, [0.1, 2.55, 0]);
    around(7, (angle, i) => {
        const [y, tall] = [1.1 + (i % 3) * 0.22, 0.28];
        const out = radius * (1 - 0.14 * (y / 1.9)) + 0.004;
        const spot = [Math.sin(angle) * out, y, Math.cos(angle) * out] as const;
        put(new BoxGeometry(0.06, tall, 0.03), DARK, spot, (slit) => {
            slit.rotation.y = angle;
        });
    });
    for (const y of [0.52, 1.3]) {
        const width = radius * (1 - 0.14 * (y / 1.9)) + 0.012;
        put(new CylinderGeometry(width, width, 0.025, 22), '#7a6044', [0, y, 0]);
    }
    // The way in to the ride, facing the court
    for (const turn of [0.35, 1.15]) {
        const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
        put(new BoxGeometry(0.3, 0.34, 0.06), DARK, [sin * 0.55, 0.17, cos * 0.55], (door) => {
            door.rotation.y = turn;
        });
    }
    // The skirt that overhangs the doors, lit red from under its edge
    put(new CylinderGeometry(radius * 0.98, SKIRT, 0.1, 22), '#6b5a48', [0, 0.46, 0]);
    put(
        new TorusGeometry(SKIRT - 0.03, 0.014, 4, 32).rotateX(Math.PI / 2),
        '#ff3426',
        [0, 0.405, 0],
        undefined,
        PATTERN.neon,
    );
}

function addHangar(put: Put): void {
    const line = spaced(at(HANGAR, 0), 0.32);
    alongLine(line, ([x0, , z0], [x1, , z1]) => {
        const half = HANGAR_TOP / 2;
        addTimber(put, WALL, [x0, half, z0], [x1, half, z1], 0.16, HANGAR_TOP);
    });
    for (const [height, thick] of [
        [HANGAR_TOP + 0.02, 0.055],
        [0.56, 0.035],
    ] as const) {
        const pipe = new CatmullRomCurve3(
            beside(line, 0.1).map(([x, , z]) => new Vector3(x, height, z)),
        );
        put(new TubeGeometry(pipe, 18, thick, 6), PIPE, [0, 0, 0]);
    }
    line.slice(1, -1).forEach(([x, , z], i) => {
        const turn = Math.atan2(-20.7 - x, -65.5 - z);
        const [ox, oz] = [Math.sin(turn) * 0.1, Math.cos(turn) * 0.1];
        const low = i % 2 === 0;
        const door = low ? ([0.2, 0.3] as const) : ([0.16, 0.14] as const);
        const y = low ? 0.16 : 0.76;
        put(new BoxGeometry(...door, 0.03), DARK, [x + ox, y, z + oz], (hole) => {
            hole.rotation.y = turn;
        });
        if (!low) return;
        put(
            new BoxGeometry(0.28, 0.025, 0.14),
            RUST,
            [x + ox * 1.6, 0.37, z + oz * 1.6],
            (sheet) => {
                sheet.rotation.set(0.35, turn, 0, 'YXZ');
            },
        );
    });
    // The cup-shaped lookout, and the walk along the cornice that it stands on
    const [px, pz] = [-22.12, -66.28];
    put(new CylinderGeometry(0.2, 0.1, 0.24, 12), '#8f877a', [px, 0.86, pz]);
    put(new CylinderGeometry(0.205, 0.205, 0.05, 12), YELLOW, [px, 0.97, pz]);
    const walk = beside(line, -0.08).map(([x, , z]) => [x, HANGAR_TOP + 0.03, z] as const);
    addPlanks(put, PIPE, walk, 0.24);
    addFence(put, beside(walk, 0.1), { colour: STEEL, height: 0.12, gap: 0.34, thick: 0.012 });
}

function addGallery(put: Put): void {
    const line = at(GALLERY.line, GALLERY.deck);
    addPlanks(put, '#56534e', line, GALLERY.width, 0.05);
    for (const side of [-1, 1]) {
        const edge = beside(line, side * (GALLERY.width / 2 - 0.01));
        addFence(put, edge, { colour: STEEL, height: 0.13, gap: 0.26, thick: 0.013 });
        for (const [x, y, z] of beside(line, side * 0.1).slice(1, -1)) {
            put(new BoxGeometry(0.045, y, 0.045), STEEL, [x, y / 2, z]);
        }
    }
}

// Stacked discs on the clifftop above the hangar.
function addFinial(put: Put): void {
    const [x, z] = [-23.35, -66.05];
    [
        [0.14, 1.52],
        [0.24, 1.66],
        [0.18, 1.74],
        [0.27, 1.82],
        [0.12, 1.9],
    ].forEach(([radius = 0, y = 0]) =>
        put(new CylinderGeometry(radius, radius, 0.06, 12), '#6a6660', [x, y, z]),
    );
    put(new CylinderGeometry(0.1, 0.13, 0.7, 10), '#6a6660', [x, 1.57, z]);
    put(new CylinderGeometry(0.008, 0.012, 0.4, 4), STEEL, [x, 2.08, z]);
}

const PIT: readonly Spot[] = [...HANGAR, [-20.5, -66.95], ...RAIL];

export function addFalconBerth(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addTower(pieces.group(TOWER.x, TOWER.z));
    put(prism(PIT, [0, 0.045]), '#4a4743', [0, 0, 0]);
    addHangar(put);
    addGallery(put);
    addFinial(put);
    addFence(put, at(RAIL, 0), { colour: RUST, height: 0.15, bars: 5, gap: 0.24, thick: 0.018 });
}

export const falconFootprints = (): readonly Flat[] => [
    circle(TOWER.x, TOWER.z, TOWER.radius + 0.04),
    PIT.flat(),
    [...beside(at(RAIL, 0), 0.05), ...beside(at(RAIL, 0), -0.05).toReversed()].flatMap(
        ([x, , z]) => [x, z],
    ),
    ...GALLERY.line.slice(1, -1).map(([x, z]) => circle(x, z, 0.13)),
];
export const falconRoofs = (): readonly Flat[] => {
    const line = at(GALLERY.line, 0);
    const [left, right] = [beside(line, 0.16), beside(line, -0.16)];
    return [
        [...left, ...right.toReversed()].flatMap(([x, , z]) => [x, z]),
        circle(TOWER.x, TOWER.z, SKIRT),
    ];
};
