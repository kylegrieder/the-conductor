import { Raycaster, Vector3, type Object3D } from 'three';

import type { ResortMap } from '../map/types';

const ABOVE_EVERYTHING = 50;
const STRAIGHT_DOWN = new Vector3(0, -1, 0);

// Rides with a coaster's open track overhead, which would hide a column that began below it.
const LIFTED: ReadonlyMap<string, number> = new Map([
    ['86ab3069-110d-49c5-a7e7-29ddf28695a6', 3.2],
    ['f44a5072-3cda-4c7c-8574-33ad09d16cca', 1.4],
]);

// The height of whatever stands at each ride, so a column can rise from its top and be seen whole.
export function footings(map: ResortMap, solids: readonly Object3D[]): ReadonlyMap<string, number> {
    solids.forEach((solid) => solid.updateMatrixWorld(true));
    const ray = new Raycaster();
    return new Map(
        map.rides.map(({ id, x, z }) => {
            ray.set(new Vector3(x, ABOVE_EVERYTHING, z), STRAIGHT_DOWN);
            const [highest] = ray.intersectObjects([...solids]);
            return [id, Math.max(highest?.point.y ?? 0, LIFTED.get(id) ?? 0)];
        }),
    );
}
