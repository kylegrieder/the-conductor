import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addDeck, addPiles } from './raised-deck';
import { slopes, wedge } from './shapes';
import { addFence, addTimber } from './timber';
import { LAGOON_WALK } from './waterfront-ways';

const [CREAM, TRIM, BLUE] = ['#e8d6a0', '#f2ebd8', '#4a8fd0'];
const [COPPER, GLASS] = ['#b07a4a', '#4f8f98'];

const FRONT = { x: -23.15, z: 33.02 } as const;
const FRONT_WIDE = 4.9;
const DOME = { x: -2.9, z: -0.55 } as const;

// Half a drum on its edge, facing south, for arches and barrel roofs.
const arch = (radius: number, thick: number) =>
    new CylinderGeometry(radius, radius, thick, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(
        -Math.PI / 2,
    );

function addCupola(put: Put, x: number, y: number, z: number): void {
    put(new CylinderGeometry(0.1, 0.11, 0.16, 8), TRIM, [x, y + 0.08, z]);
    put(new SphereGeometry(0.12, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), COPPER, [x, y + 0.16, z]);
    put(new ConeGeometry(0.02, 0.14, 5), '#d9a93f', [x, y + 0.34, z]);
}

// The aquarium palace of The Little Mermaid, with a great arch between two long wings.
function addMermaid(pieces: Pieces): void {
    const put = pieces.group(FRONT.x, FRONT.z);
    put(new BoxGeometry(FRONT_WIDE, 1.12, 0.2), CREAM, [0, 0.56, -0.02], undefined, WALL.arcade);
    put(new BoxGeometry(FRONT_WIDE + 0.06, 0.06, 0.28), TRIM, [0, 1.13, 0]);
    put(new BoxGeometry(FRONT_WIDE + 0.06, 0.1, 0.28), TRIM, [0, 0.05, 0]);
    for (const side of [-1, 1]) {
        const roof = new CylinderGeometry(0.3, 0.3, 1.5, 9, 1, false, -Math.PI / 2, Math.PI);
        put(roof.rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), BLUE, [side * 1.62, 1.14, -0.24]);
        addCupola(put, side * 0.92, 1.42, 0.04);
        addCupola(put, side * 2.36, 1.14, 0.04);
        put(new BoxGeometry(0.2, 1.42, 0.3), TRIM, [side * 0.92, 0.71, 0.02]);
    }
    put(new BoxGeometry(1.7, 1.1, 0.26), CREAM, [0, 0.55, 0.02]);
    put(arch(0.85, 0.26), CREAM, [0, 1.1, 0.02]);
    put(arch(0.72, 0.28), TRIM, [0, 1.08, 0.03]);
    put(arch(0.6, 0.3), GLASS, [0, 1.06, 0.04]);
    put(new BoxGeometry(1.2, 0.74, 0.3), GLASS, [0, 0.7, 0.04]);
    for (const x of [-0.3, 0, 0.3]) {
        put(new BoxGeometry(0.025, 1.14, 0.02), TRIM, [x, 0.9, 0.2]);
    }
    put(new BoxGeometry(1.2, 0.025, 0.02), TRIM, [0, 1.06, 0.2]);
    // A shell on the keystone
    put(new SphereGeometry(0.13, 8, 5).scale(1.2, 1, 0.5), COPPER, [0, 1.9, 0.14]);
    const dome = new SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    put(new CylinderGeometry(0.5, 0.5, 0.3, 14), TRIM, [DOME.x, 1.27, DOME.z]);
    put(dome, BLUE, [DOME.x, 1.42, DOME.z]);
}

export const JELLY_TOWERS = [
    [-34.62, 34.72],
    [-33.62, 34.08],
] as const;

// Two towers wrapped in kelp, which lift riders under their jellyfish.
function addJellyfish(pieces: Pieces): void {
    JELLY_TOWERS.forEach(([x, z], tower) => {
        const put = pieces.group(x, z);
        put(new CylinderGeometry(0.32, 0.36, 0.1, 12), '#cdbfa4', [0, 0.05, 0]);
        put(new CylinderGeometry(0.06, 0.1, 2.1, 8), '#2e7a8c', [0, 1.1, 0]);
        around(11, (_, i) => {
            const [from, to] = [i * 1.15, (i + 1) * 1.15].map((angle, k) => {
                const y = 0.15 + (i + k) * 0.17;
                return [Math.sin(angle) * 0.1, y, Math.cos(angle) * 0.1] as const;
            });
            if (from && to) addTimber(put, '#4e8a4a', from, to, 0.04);
        });
        around(7, (angle) => {
            put(
                new ConeGeometry(0.05, 0.42, 4),
                '#a8803a',
                [Math.sin(angle) * 0.13, 2.22, Math.cos(angle) * 0.13],
                (frond) => {
                    frond.rotation.set(Math.cos(angle) * 0.6, 0, -Math.sin(angle) * 0.6);
                },
            );
        });
        const colours = ['#e86a2a', '#c83a78', '#c8303a'];
        around(6, (angle, i) => {
            const at = [Math.sin(angle) * 0.29, Math.cos(angle) * 0.29] as const;
            const y = tower ? 1.35 : 0.75;
            const bell = new SphereGeometry(0.11, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2);
            put(bell, colours[i % 3] ?? '#e86a2a', [at[0], y, at[1]]);
            put(new CylinderGeometry(0.105, 0.105, 0.01, 8), '#f2d8c0', [at[0], y, at[1]]);
            put(new BoxGeometry(0.09, 0.05, 0.05), '#e8c84a', [at[0], y - 0.22, at[1]]);
            put(new CylinderGeometry(0.006, 0.006, 0.2, 3, 1, true), '#e8e4d8', [
                at[0],
                y - 0.1,
                at[1],
            ]);
        });
    });
}

const BARN = { x: -34.98, z: 30.05 } as const;

// The barn where guests board Goofy's Sky School, under a striped roof.
function addSkySchoolBarn(pieces: Pieces): void {
    const put = pieces.group(BARN.x, BARN.z);
    for (const x of [-0.48, 0.48]) {
        for (const z of [-0.6, 0, 0.6]) {
            put(new BoxGeometry(0.04, 0.6, 0.04), '#b0302e', [x, 0.3, z]);
        }
    }
    for (let i = 0; i < 8; i++) {
        put(slopes(1.1, 0.2, 0.18, 0.12), i % 2 ? '#e8b83a' : '#c8403a', [
            0,
            0.7,
            -0.63 + i * 0.18,
        ]);
    }
    put(new BoxGeometry(1.1, 0.62, 0.06), '#d8904a', [0, 0.31, 0.76], undefined, WALL.planks);
    put(wedge(1.2, 0.42, 0.08), '#d8904a', [0, 0.62, 0.76]);
    put(new BoxGeometry(0.34, 0.4, 0.08), '#3a2a24', [0, 0.2, 0.77]);
    for (const side of [-1, 1]) {
        addTimber(put, '#b0302e', [side * 0.62, 0.6, 0.79], [0, 1.06, 0.79], 0.05);
    }
}

// The white and teal tower beside Corn Dog Castle.
const CASTLE_TOWER = { x: -31.95, z: 30.1 } as const;

function addCastleTower(pieces: Pieces): void {
    const put = pieces.group(CASTLE_TOWER.x, CASTLE_TOWER.z);
    const corners = [-0.14, 0.14].flatMap((x) => [-0.14, 0.14].map((z) => [x, z] as const));
    for (const [x, z] of corners) {
        put(new BoxGeometry(0.03, 1.5, 0.03), '#edebe2', [x, 0.75, z]);
    }
    for (const y of [0.7, 1, 1.3]) {
        put(new BoxGeometry(0.32, 0.03, 0.32), '#3e8a9a', [0, y, 0]);
        for (const z of [-0.15, 0.15]) {
            addTimber(put, '#3e8a9a', [-0.14, y - 0.28, z], [0.14, y, z], 0.018);
        }
    }
    put(new BoxGeometry(0.42, 0.06, 0.42), '#edebe2', [0, 1.5, 0]);
    put(new ConeGeometry(0.3, 0.46, 4).rotateY(Math.PI / 4), '#8fc0d8', [0, 1.76, 0]);
}

// Square platforms for watching the shows on the water, each beside the planked walk.
const VIEWPOINTS = [
    [-19.95, 37.68],
    [-22.4, 38.72],
    [-24.85, 37.75],
    [-27.32, 36.88],
] as const;

function addLagoonWalk(put: Put): void {
    addDeck(put, LAGOON_WALK, {
        deck: '#9c8c76',
        side: '#5d4a3a',
        fence: { colour: '#26292a', height: 0.12, bars: 2, gap: 0.24, thick: 0.009 },
        open: [
            [-22.6, 37.76, 0.42],
            [-21.05, 37.5, 0.28],
        ],
    });
    addPiles(put, LAGOON_WALK, { colour: '#5a4636', gap: 0.45, radius: 0.025 });
    for (const [x, z] of VIEWPOINTS) {
        put(new BoxGeometry(0.4, 0.1, 0.4), '#bdb4a4', [x, 0.05, z]);
        put(new BoxGeometry(0.42, 0.02, 0.42), '#b89a6a', [x, 0.11, z]);
    }
}

// Stone posts and a rail round the water's side of the Silly Symphony Swings.
const SWINGS = { x: -33.95, z: 38.2, radius: 1.42 } as const;

// Its posts, or places a little inside or outside them.
const swingsPosts = (out = 0) =>
    Array.from({ length: 10 }, (_, i) => {
        const angle = -0.55 + (i / 9) * 2.5;
        const { x, z, radius } = SWINGS;
        const far = radius + out;
        return [x + Math.sin(angle) * far, 0, z + Math.cos(angle) * far] as const;
    });

function addSwingsRing(put: Put): void {
    for (const [x, , z] of swingsPosts()) {
        put(new CylinderGeometry(0.05, 0.06, 0.2, 6), '#cdbfa4', [x, 0.1, z]);
        put(new SphereGeometry(0.05, 6, 4), '#cdbfa4', [x, 0.22, z]);
    }
    addFence(put, swingsPosts(), {
        colour: '#26292a',
        height: 0.13,
        bars: 2,
        gap: 0.5,
        thick: 0.009,
    });
}

export function addParadiseGardens(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addMermaid(pieces);
    addJellyfish(pieces);
    addSkySchoolBarn(pieces);
    addCastleTower(pieces);
    addLagoonWalk(put);
    addSwingsRing(put);
}

const square = ({ x, z }: { x: number; z: number }, wide: number, deep: number): Flat =>
    placed({ x, z, turn: 0 }, [
        [-wide / 2, -deep / 2],
        [wide / 2, -deep / 2],
        [wide / 2, deep / 2],
        [-wide / 2, deep / 2],
    ]);

export const swingsRing = (): readonly Flat[] => [
    [...swingsPosts(0.06), ...swingsPosts(-0.06).toReversed()].flatMap(([x, , z]) => [x, z]),
    ...swingsPosts().map(([x, , z]) => circle(x, z, 0.07)),
];

export const gardensFootprints = (): readonly Flat[] => [
    // The rotunda, Golden Zephyr and the Silly Symphony Swings, which are props
    circle(-19.1, 31.9, 0.76),
    circle(-30.2, 34.8, 0.84),
    circle(-33.9, 38.2, 0.54),
    ...swingsRing(),
    square({ x: FRONT.x, z: FRONT.z + 0.04 }, FRONT_WIDE + 0.08, 0.32),
    ...JELLY_TOWERS.map(([x, z]) => circle(x, z, 0.42)),
    square({ x: BARN.x, z: BARN.z + 0.05 }, 1.2, 1.56),
    ...VIEWPOINTS.map(([x, z]) => square({ x, z }, 0.42, 0.42)),
];
// The dome of the aquarium palace and the tower beside Corn Dog Castle, on roofs of their own.
export const gardensRoofs = (): readonly Flat[] => [
    circle(FRONT.x + DOME.x, FRONT.z + DOME.z, 0.5),
    square(CASTLE_TOWER, 0.44, 0.44),
];
