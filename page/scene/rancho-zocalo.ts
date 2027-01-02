import { BoxGeometry, BufferGeometry, Float32BufferAttribute } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBlockHouse } from './flat-roofs';
import type { Pieces, Put } from './pieces';
import { slopes } from './shapes';

type Spot = readonly [x: number, z: number];

// The sunburst of shade cloth over the patio of Rancho del Zocalo, clockwise round its edge.
const HEART: Spot = [-9.6, -36.35];
const RIM: readonly Spot[] = [
    [-10.35, -36.1],
    [-10.5, -36.5],
    [-10.64, -37.05],
    [-10.42, -37.55],
    [-10.17, -38],
    [-9.85, -38.1],
    [-9.55, -38.05],
    [-9.3, -37.75],
    [-9.1, -37.45],
    [-8.95, -37.1],
];
const CLOTHS = [
    '#dcbf92',
    '#d3ac7c',
    '#dd7a42',
    '#c48a72',
    '#e6bd80',
    '#dd7a42',
    '#e9e0cf',
] as const;
const [LOW, HIGH] = [0.46, 0.6];

function cloth([ax, az]: Spot, [bx, bz]: Spot): BufferGeometry {
    const [hx, hz] = HEART;
    const near = (x: number, z: number) => [hx + (x - hx) * 0.15, LOW, hz + (z - hz) * 0.15];
    const points = [
        ...[...near(ax, az), bx, HIGH, bz, ax, HIGH, az],
        ...[...near(ax, az), ...near(bx, bz), bx, HIGH, bz],
    ];
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    return geometry;
}

function addSunburst(put: Put): void {
    RIM.slice(1).forEach((spot, i) => {
        const before = RIM[i] ?? spot;
        put(cloth(before, spot), CLOTHS[i % CLOTHS.length] ?? CLOTHS[0], [0, 0, 0]);
        put(new BoxGeometry(0.025, HIGH, 0.025), '#5a4636', [spot[0], HIGH / 2, spot[1]]);
    });
}

// The long white-roofed hall of the restaurant, and the slatted shade along its west side.
const HALL: readonly Spot[] = [
    [-7.95, -37.65],
    [-7.5, -37.3],
    [-8.35, -36.2],
    [-8.8, -36.3],
];
const HALL_TURN = Math.atan2(1.1, 0.85);

export const ranchoFootprints = (): readonly Flat[] => [HALL.flat()];
// Nothing grows through the cloth.
export const ranchoRoofs = (): readonly Flat[] => [[...RIM, HEART].flat()];

export function addRancho(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addSunburst(put);
    addBlockHouse(put, {
        ...{ outline: HALL, high: 0.62, windows: WALL.arcade },
        ...{ wall: '#d9a25e', roof: '#ecebe5', rim: '#d8b487' },
    });
    const east = pieces.group(-7.86, -36.68, 1, { turn: HALL_TURN });
    east(slopes(1.3, 0.14, 0.34, 0.3), '#a9583c', [0, 0.57, 0]);
    east(new BoxGeometry(1.2, 0.5, 0.2), '#d9a25e', [0, 0.25, 0], undefined, WALL.arcade);
    const shade = pieces.group(-8.62, -36.95, 1, { turn: HALL_TURN });
    for (let i = 0; i < 9; i++) {
        shade(new BoxGeometry(0.09, 0.02, 0.34), '#77716a', [(i - 4) * 0.13, 0.44, 0]);
    }
}
