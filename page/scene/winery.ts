import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addHall, hallFootprints, METRE, type Hall } from './levels';
import type { Pieces } from './pieces';
import { addRoofPlan } from './roof-units';
import { addUmbrella } from './umbrellas';

const [WALLS, PLACE] = ['#ecd9b4', { x: -9.3, z: 28.4 }];
const TURN = 0.16;

// The kitchens of the Wine Country Trattoria, whose flat roofs lie behind its tiled one.
const KITCHENS: Hall = {
    ...PLACE,
    turn: TURN,
    wall: WALLS,
    windows: WALL.arcade,
    levels: [
        ['white', -2.1, 0.5, -1, -0.45, 4.4],
        ['pale', -3.1, -2.1, -1.1, -0.1, 4.5],
        ['white', 0.24, 0.52, -0.95, -0.2, 6.2],
        // The low roofs round the little court to the east
        ['clay', 0.53, 1.24, -0.98, -0.78, 3.4],
        ['clay', 0.72, 1, -0.78, -0.12, 3.5, 4.5],
        ['olive', 1.46, 2.2, -1.03, -0.5, 3.6, 6.6],
        ['clay', 1.46, 1.98, -0.5, -0.2, 4.4, 5.6],
    ],
};
// The dining hall and its tower, turned to slope from north to south.
const DINING: Hall = {
    ...PLACE,
    turn: TURN - Math.PI / 2,
    wall: WALLS,
    windows: WALL.arcade,
    levels: [
        ['clay', -0.45, 0.2, -0.24, 2.12, 5.8, 9.3],
        ['clay', 0.2, 0.97, -0.24, 2.12, 9.3, 7.2],
        ['clay', -0.18, 0.16, -0.62, -0.06, 10.4, 12],
        ['clay', 0.16, 0.5, -0.62, -0.06, 12, 10.4],
        ['clay', 0.5, 0.86, -0.6, -0.24, 7.4],
    ],
};

const COURT_PARASOLS = [
    [-8.25, 27.68],
    [-8.05, 27.5],
] as const;

export function addWinery(pieces: Pieces): void {
    addHall(pieces, KITCHENS);
    addHall(pieces, DINING);
    const put = pieces.group(0, 0);
    for (const [x, z] of COURT_PARASOLS) addUmbrella(put, x, z, '#3560b0', 0.13);
    addRoofPlan(pieces.group(PLACE.x, PLACE.z, 1, { turn: TURN }), {
        high: 4.4 * METRE,
        units: {
            plant: [
                [-1.25, -0.72, 0.26, 0.26, 0.12],
                [-0.62, -0.68, 0.3, 0.2, 0.08],
                [-2.7, -0.55, 0.16, 0.5, 0.1],
            ],
            patch: [[-1.75, -0.7, 0.3, 0.36, 0.14]],
        },
    });
}

export const wineryFootprints = (): readonly Flat[] => [KITCHENS, DINING].flatMap(hallFootprints);
