import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import { around, type Put } from './pieces';
import { slopes } from './storefronts';

export { mansion } from './haunted-mansion';

const GOLD = '#d9a93f';
const SIDES = [-1, 1] as const;

export function station(put: Put): void {
    const [brick, stone, cream] = ['#8a4a42', '#a9a5a0', '#d9c49a'];
    const [shingle, iron] = ['#75655a', '#2e2f30'];
    put(new BoxGeometry(1.1, 0.5, 0.62), brick, [0, 0.25, 0]);
    put(new BoxGeometry(1.2, 0.06, 0.74), cream, [0, 0.52, 0]);
    put(slopes(1.16, 0.44, 0.7, 0.62), shingle, [0, 0.77, 0]);
    put(new BoxGeometry(0.72, 0.05, 0.44), cream, [0, 1, 0]);
    put(new BoxGeometry(0.72, 0.06, 0.012), iron, [0, 1.05, 0]);
    // From the square, the clock tower is on the left and the squat pavilion on the right.
    for (const [x, wide, height, rise, top] of [
        [-0.72, 0.5, 1.02, 0.86, 0.2],
        [0.72, 0.56, 0.68, 0.56, 0.55],
    ] as const) {
        put(new BoxGeometry(wide, height, wide + 0.16), brick, [x, height / 2, 0]);
        put(new BoxGeometry(wide + 0.03, 0.1, wide + 0.19), stone, [x, 0.05, 0]);
        put(new BoxGeometry(wide + 0.12, 0.1, wide + 0.28), cream, [x, height, 0]);
        const roof = slopes(wide + 0.06, rise, wide + 0.2, top);
        put(roof, shingle, [x, height + 0.05 + rise / 2, 0]);
        const crown = height + rise + 0.09;
        put(new BoxGeometry(wide * top + 0.08, 0.08, wide * top + 0.1), iron, [x, crown, 0]);
        put(new CylinderGeometry(0.01, 0.01, 0.5, 5), '#ece8dc', [x, crown + 0.27, 0]);
        put(new BoxGeometry(0.2, 0.12, 0.01), x < 0 ? '#b23a3f' : '#3f6da8', [
            x + 0.1,
            crown + 0.45,
            0,
        ]);
    }
    for (const side of SIDES) {
        const clock = new CylinderGeometry(0.15, 0.15, 0.05, 18).rotateX(Math.PI / 2);
        put(clock, '#ffffff', [-0.72, 1.1, side * 0.42]);
        for (const x of [-0.3, 0, 0.3]) {
            put(new BoxGeometry(0.13, 0.2, 0.1), cream, [x, 0.72, side * 0.29]);
        }
        // The platforms are open sheds on posts.
        put(slopes(1.5, 0.16, 0.66, 0.4), '#9a8467', [side * 1.74, 0.5, 0]);
        for (let i = 0; i < 8; i++) {
            const z = i % 2 ? 0.22 : -0.22;
            const at = [side * (1.12 + Math.floor(i / 2) * 0.4), 0.21, z] as const;
            put(new CylinderGeometry(0.02, 0.02, 0.42, 5), cream, at);
        }
    }
}

export function carrousel(put: Put): void {
    put(new CylinderGeometry(1.05, 1.05, 0.08, 28), '#d8b8a4', [0, 0.04, 0]);
    put(new CylinderGeometry(0.28, 0.28, 0.75, 12), '#f0d9a8', [0, 0.42, 0]);
    const stripes = 16;
    around(stripes, (angle, i) => {
        const slice = new CylinderGeometry(0.05, 1.12, 0.5, 2, 1, false, angle, 0.394);
        put(slice, ['#7a62b0', '#f2edf2', '#e9a9c9', '#f2edf2'][i % 4] ?? GOLD, [0, 1.02, 0]);
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        put(new CylinderGeometry(0.015, 0.015, 0.7, 5), GOLD, [x * 0.82, 0.42, z * 0.82]);
        put(new BoxGeometry(0.07, 0.12, 0.2), '#ffffff', [x * 0.82, 0.32, z * 0.82], (horse) => {
            horse.rotation.y = angle + Math.PI / 2;
        });
    });
    put(new CylinderGeometry(1.14, 1.14, 0.1, 28, 1, true), '#66aad1', [0, 0.76, 0]);
    put(new ConeGeometry(0.05, 0.3, 8), GOLD, [0, 1.4, 0]);
}
