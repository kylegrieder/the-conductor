import { BoxGeometry, ConeGeometry } from 'three';

import type { Flat } from '../map/types';
import { addGardenDining, diningFootprints, diningRoofs } from './garden-dining';
import { addGateways, gatewayFootprints, gatewayRoofs } from './garden-gateways';
import { addJellyfish, jellyFootprints, jellyRoofs } from './jumpin-jellyfish';
import { addMermaidPalace, palaceFootprints, palaceRoofs } from './mermaid-palace';
import { circle, placed } from './outline';
import { type Pieces, type Put } from './pieces';
import { addDeck, addPiles } from './raised-deck';
import { addSkySchool, skySchoolFootprints, skySchoolRoofs } from './sky-school';
import { addSwingsDeck, swingsFootprints, swingsRoofs } from './swings-deck';
import { addTimber } from './timber';
import { LAGOON_WALK } from './waterfront-ways';

// The white and teal tower beside Corn Dog Castle.
const CASTLE_TOWER = { x: -31.95, z: 30.1 } as const;

export function addCastleTower(pieces: Pieces): void {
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

export function addLagoonWalk(put: Put): void {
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

export function addParadiseGardens(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addMermaidPalace(pieces);
    addGardenDining(pieces);
    addGateways(pieces);
    addJellyfish(pieces);
    addSkySchool(pieces);
    addCastleTower(pieces);
    addLagoonWalk(put);
    addSwingsDeck(pieces);
}

const square = ({ x, z }: { x: number; z: number }, wide: number, deep: number): Flat =>
    placed({ x, z, turn: 0 }, [
        [-wide / 2, -deep / 2],
        [wide / 2, -deep / 2],
        [wide / 2, deep / 2],
        [-wide / 2, deep / 2],
    ]);

export const gardensFootprints = (): readonly Flat[] => [
    // The rotunda and Golden Zephyr, which are props
    circle(-19.1, 31.9, 0.76),
    circle(-30.2, 34.8, 0.84),
    ...swingsFootprints(),
    ...palaceFootprints(),
    ...jellyFootprints(),
    ...diningFootprints(),
    ...gatewayFootprints(),
    ...skySchoolFootprints(),
    ...VIEWPOINTS.map(([x, z]) => square({ x, z }, 0.42, 0.42)),
];
// What stands over a walk: the palace's arcade, the green one, the school's station, the
// swings' deck, the castle's tower and the rockets of Golden Zephyr.
export const gardensRoofs = (): readonly Flat[] => [
    ...palaceRoofs(),
    ...diningRoofs(),
    ...gatewayRoofs(),
    ...skySchoolRoofs(),
    ...swingsRoofs(),
    ...jellyRoofs(),
    square(CASTLE_TOWER, 0.44, 0.44),
    circle(-30.2, 34.8, 1.6),
];
