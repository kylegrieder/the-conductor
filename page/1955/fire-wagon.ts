import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import type { Put } from '../scene/pieces';
import type { StreetVehicle } from '../scene/street-route';
import { CAR_LANE } from '../scene/street-route';

const [RED, GOLD, BRASS, WOOD] = ['#b8302a', '#d9a83a', '#c9a24a', '#a8845a'];

export const FIRE_WAGON: StreetVehicle = {
    ...{ name: 'engine', curve: CAR_LANE, seconds: 250, start: 0.62 },
    ...{ length: 0.46, width: 0.19, high: 0.34 },
};
// Two whites side by side.
export const FIRE_TEAM = [-0.065, 0.065] as const;
export const WHITE_COAT = { '#8a4a22': '#efeae0', '#e0c28a': '#d8d0c2', '#efe6d6': '#f6f2ea' };

// A red hose wagon with gold wheels, a brass rail and a ladder along each side.
export function addFireWagon(put: Put): void {
    put(new BoxGeometry(0.15, 0.09, 0.36), RED, [0, 0.17, -0.03]);
    put(new BoxGeometry(0.155, 0.012, 0.365), GOLD, [0, 0.19, -0.03]);
    put(new BoxGeometry(0.16, 0.03, 0.09), '#2c2622', [0, 0.26, 0.13]);
    put(new BoxGeometry(0.15, 0.08, 0.02), RED, [0, 0.29, 0.08]);
    put(new CylinderGeometry(0.05, 0.05, 0.1, 10).rotateZ(Math.PI / 2), WOOD, [0, 0.24, -0.08]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.008, 0.01, 0.42), BRASS, [side * 0.085, 0.235, -0.03]);
        put(new BoxGeometry(0.008, 0.03, 0.4), WOOD, [side * 0.088, 0.2, -0.03]);
        put(new SphereGeometry(0.018, 6, 5), BRASS, [side * 0.08, 0.3, 0.12]);
        for (const [z, radius] of [
            [-0.15, 0.09],
            [0.12, 0.07],
        ] as const)
            put(new CylinderGeometry(radius, radius, 0.016, 12).rotateZ(Math.PI / 2), GOLD, [
                side * 0.095,
                radius,
                z,
            ]);
    }
    put(new SphereGeometry(0.03, 7, 5), '#2f3f6a', [0, 0.32, 0.12]);
    put(new SphereGeometry(0.02, 7, 5), '#d9a37c', [0, 0.36, 0.12]);
}
