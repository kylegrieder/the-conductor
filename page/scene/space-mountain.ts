import { BoxGeometry, ConeGeometry, CylinderGeometry, LatheGeometry, Vector2 } from 'three';

import { around, type Put } from './pieces';

const EAVE = 1.4;
const COLLAR = 2.5;
const COLLAR_SHARE = 0.43;
const RIBS = 32;
const WHITE = '#f1efe8';
const RIB = '#fbf9f3';
const PANEL = '#d6d5cf';

// The roof dips a little between the eave and the collar, like a circus tent.
const PROFILE = [
    [1, EAVE],
    [0.84, 1.62],
    [0.68, 1.91],
    [0.54, 2.23],
    [COLLAR_SHARE, COLLAR],
] as const;

function addSpires(put: Put, radius: number): void {
    around(6, (angle) => {
        for (const [i, height] of [0.65, 0.95, 0.75].entries()) {
            const turn = angle + 0.3 + (i - 1) * 0.1;
            const at = [Math.cos(turn) * radius, COLLAR + height / 2, Math.sin(turn) * radius];
            put(new ConeGeometry(0.05, height, 4), RIB, [at[0] ?? 0, at[1] ?? 0, at[2] ?? 0]);
        }
    });
    const mast = [0.35, -0.2] as const;
    around(3, (angle) => {
        const [x, z] = [Math.cos(angle) * 0.13, Math.sin(angle) * 0.13];
        put(new ConeGeometry(0.045, 1, 4), RIB, [mast[0] + x, 3.65, mast[1] + z]);
    });
    put(new ConeGeometry(0.055, 1.3, 5), RIB, [mast[0], 3.85, mast[1]]);
}

export function addSpaceMountain(put: Put, radius: number): void {
    put(new CylinderGeometry(radius * 0.93, radius * 0.9, 1, 48), '#eceae3', [0, 0.5, 0]);
    for (const [share, y] of [
        [1.2, 1],
        [1.1, 1.08],
    ] as const) {
        const size = radius * share;
        put(new CylinderGeometry(size, size, 0.06, 48), '#eceae3', [0, y, 0]);
    }
    // Dark glass under the eave makes the roof seem to float.
    put(new CylinderGeometry(radius * 0.94, radius * 0.92, 0.4, 48), '#3a4356', [0, 1.2, 0]);
    const roof = PROFILE.map(([share, y]) => new Vector2(share * radius, y));
    put(new LatheGeometry(roof, 64), PANEL, [0, 0, 0]);
    put(new CylinderGeometry(radius * 1.01, radius * 0.99, 0.07, 64), WHITE, [0, EAVE, 0]);
    around(RIBS, (angle) => {
        PROFILE.slice(1).forEach(([share, y], i) => {
            const [outer, low] = PROFILE[i] ?? [1, EAVE];
            const [run, rise] = [(outer - share) * radius, y - low];
            const middle = ((outer + share) / 2) * radius;
            const at = [Math.cos(angle) * middle, (y + low) / 2, Math.sin(angle) * middle] as const;
            put(new BoxGeometry(Math.hypot(run, rise), 0.13, 0.07), RIB, at, (rib) => {
                rib.rotation.order = 'YXZ';
                rib.rotation.set(0, -angle, -Math.atan2(rise, run));
            });
        });
    });
    const collar = COLLAR_SHARE * radius;
    for (const [share, y, height] of [
        [1.12, COLLAR, 0.05],
        [0.94, COLLAR + 0.17, 0.32],
        [1.02, COLLAR + 0.35, 0.05],
        [0.66, COLLAR + 0.48, 0.24],
        [0.74, COLLAR + 0.62, 0.05],
    ] as const) {
        const size = collar * share;
        put(new CylinderGeometry(size, size * 0.98, height, 48), WHITE, [0, y, 0]);
    }
    addSpires(put, collar * 1.06);
}
