import { BufferGeometry, Float32BufferAttribute } from 'three';

import { WALL } from './architecture';
import { addBlockHouse } from './flat-roofs';
import type { Pieces } from './pieces';

// The hall of the Café Orleans, clockwise from the corner nearest the river.
export const CAFE_HALL: readonly (readonly [x: number, z: number])[] = [
    [-20.34, -23.5],
    [-19.84, -23.17],
    [-19.86, -22.85],
    [-20.28, -22.3],
    [-20.72, -22.45],
];
const [EAVES, PEAK] = [1.02, 1.3];
const RIDGE = [-20.24, -22.9] as const;

// One slope from each side of the hall up to a single point.
function tent(): BufferGeometry {
    const points = CAFE_HALL.flatMap(([x, z], i) => {
        const [nextX, nextZ] = CAFE_HALL[(i + 1) % CAFE_HALL.length] ?? RIDGE;
        return [nextX, EAVES, nextZ, x, EAVES, z, RIDGE[0], PEAK, RIDGE[1]];
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    geometry.computeVertexNormals();
    return geometry;
}

export function addCafeHall(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBlockHouse(put, {
        ...{ outline: CAFE_HALL, high: EAVES - 0.01, windows: WALL.arcade },
        ...{ wall: '#dfd0a4', roof: '#d8cd98', rim: '#efe6cf' },
    });
    put(tent(), '#dccf96', [0, 0, 0]);
}
