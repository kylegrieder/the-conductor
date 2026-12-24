import { Raycaster, Vector3, type Object3D } from 'three';

import type { ResortMap } from '../map/types';

const ABOVE_EVERYTHING = 50;
const STRAIGHT_DOWN = new Vector3(0, -1, 0);

// The height of whatever stands at each ride, so a column can rise from its top and be seen whole.
export function footings(map: ResortMap, solids: readonly Object3D[]): ReadonlyMap<string, number> {
    solids.forEach((solid) => solid.updateMatrixWorld(true));
    const ray = new Raycaster();
    return new Map(
        map.rides.map(({ id, x, z }) => {
            ray.set(new Vector3(x, ABOVE_EVERYTHING, z), STRAIGHT_DOWN);
            const [highest] = ray.intersectObjects([...solids]);
            return [id, highest?.point.y ?? 0];
        }),
    );
}
