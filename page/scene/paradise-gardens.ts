import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addGardenDining, diningFootprints, diningRoofs } from './garden-dining';
import { addMermaidPalace, palaceFootprints, palaceRoofs } from './mermaid-palace';
import { circle, placed } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { JELLY_TOWERS } from './pier-rides';
import { addDeck, addPiles } from './raised-deck';
import { wedge } from './shapes';
import { addFence, addTimber } from './timber';
import { LAGOON_WALK } from './waterfront-ways';

// Two towers wrapped in kelp, which lift riders under their jellyfish.
function addJellyfish(pieces: Pieces): void {
    JELLY_TOWERS.forEach(([x, z]) => {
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
        // The crown, which looks like a blue wheel with a bronze rim from above
        put(new CylinderGeometry(0.33, 0.12, 0.12, 14), '#54708e', [0, 2.2, 0]);
        put(
            new SphereGeometry(0.09, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2),
            '#3f9fd8',
            [0, 2.26, 0],
        );
        around(12, (angle) => {
            const at = [Math.sin(angle) * 0.35, 2.27, Math.cos(angle) * 0.35] as const;
            put(new ConeGeometry(0.05, 0.2, 4, 1, true), '#b08a4a', at);
        });
    });
}

const BARN = { x: -35.38, z: 29.44 } as const;
// Its front posts stand closer together, because the coaster dips past the western one.
const BARN_POSTS = [
    [-0.44, -0.62],
    [0.44, -0.62],
    [-0.44, 0],
    [0.44, 0],
    [-0.24, 0.7],
    [0.44, 0.7],
] as const;

// The barn where guests board Goofy's Sky School, under long pale panels with gaps between them.
function addSkySchoolBarn(pieces: Pieces): void {
    const put = pieces.group(BARN.x, BARN.z);
    const red = '#b0302e';
    for (const [x, z] of BARN_POSTS) put(new BoxGeometry(0.04, 0.6, 0.04), red, [x, 0.3, z]);
    put(new BoxGeometry(0.97, 0.05, 1.35), '#7a4a42', [0, 0.62, 0]);
    for (const x of [-0.32, 0, 0.32])
        put(new BoxGeometry(0.27, 0.04, 1.32), '#ece7da', [x, 0.66, 0.02]);
    put(new BoxGeometry(0.77, 0.2, 0.06), '#d8904a', [0.12, 0.49, 0.705], undefined, WALL.planks);
    put(wedge(0.82, 0.36, 0.09), '#d8904a', [0.12, 0.59, 0.71]);
    for (const side of [-1, 1]) {
        addTimber(put, red, [0.12 + side * 0.42, 0.58, 0.74], [0.12, 0.96, 0.74], 0.05);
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
        put(new SphereGeometry(0.05, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2), '#cdbfa4', [
            x,
            0.21,
            z,
        ]);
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
    addMermaidPalace(pieces);
    addGardenDining(pieces);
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
    ...palaceFootprints(),
    ...JELLY_TOWERS.map(([x, z]) => circle(x, z, 0.42)),
    ...diningFootprints(),
    ...BARN_POSTS.map(([x, z]) => circle(BARN.x + x, BARN.z + z, 0.04)),
    ...VIEWPOINTS.map(([x, z]) => square({ x, z }, 0.42, 0.42)),
];
// What stands over a walk: the palace's arcade, the green one, the barn and the castle's tower.
export const gardensRoofs = (): readonly Flat[] => [
    ...palaceRoofs(),
    ...diningRoofs(),
    square({ x: BARN.x, z: BARN.z + 0.03 }, 1.06, 1.46),
    square(CASTLE_TOWER, 0.44, 0.44),
];
