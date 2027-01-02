import { BoxGeometry, CylinderGeometry, IcosahedronGeometry, SphereGeometry } from 'three';

import { WALL } from '../scene/architecture';
import { addWords } from '../scene/block-letters';
import { around, type Pieces } from '../scene/pieces';
import { BURGER } from './solid';

const BUN = '#e0a25c';

// A hamburger from outer space that had landed on its own counter.
export function addBurger(pieces: Pieces): void {
    const { x, z, turn, radius } = BURGER;
    const put = pieces.group(x, z, 1, { turn });
    const layer = (size: number, low: number, high: number, colour: string) =>
        put(new CylinderGeometry(size, size, high - low, 26), colour, [0, (low + high) / 2, 0]);
    layer(radius * 0.72, 0, 0.3, '#22408f');
    put(
        new BoxGeometry(radius * 1.1, 0.16, 0.05),
        '#f4d9a0',
        [0, 0.18, radius * 0.71],
        undefined,
        WALL.neon,
    );
    put(new CylinderGeometry(radius, radius * 0.86, 0.16, 26), BUN, [0, 0.38, 0]);
    layer(radius * 0.97, 0.46, 0.62, '#6e2c1e');
    layer(radius * 1.02, 0.62, 0.65, '#f2c238');
    layer(radius * 1.07, 0.65, 0.69, '#79b06a');
    layer(radius * 1.01, 0.69, 0.74, '#c8342c');
    const top = new SphereGeometry(radius, 26, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.52, 1);
    put(top, BUN, [0, 0.74, 0]);
    // Portholes round the patty, and sesame seeds
    around(14, (angle) => {
        const at = [
            Math.sin(angle) * radius * 0.97,
            0.54,
            Math.cos(angle) * radius * 0.97,
        ] as const;
        put(new SphereGeometry(0.05, 8, 6), '#e4ecee', at);
    });
    for (let i = 0; i < 46; i++) {
        const [angle, up] = [i * 2.4, 0.25 + (i / 46) * 1.1];
        const out = Math.cos(up) * radius;
        const at = [
            Math.sin(angle) * out,
            0.745 + Math.sin(up) * radius * 0.52,
            Math.cos(angle) * out,
        ];
        const [sx = 0, sy = 0, sz = 0] = at;
        put(new IcosahedronGeometry(0.018, 0), '#fbeed0', [sx, sy, sz]);
    }
    for (const side of [-0.5, 0.5]) {
        put(new BoxGeometry(0.1, 0.36, 0.1), BUN, [side * radius * 1.5, 0.18, radius * 0.72]);
        put(new BoxGeometry(0.16, 0.05, 0.16), '#c8342c', [
            side * radius * 1.5,
            0.025,
            radius * 0.72,
        ]);
    }
    const sign = { x, z, turn, out: radius * 0.45 };
    addWords(pieces, sign, 'BURGER', {
        gap: 0.2,
        base: 1.28,
        height: 0.24,
        colour: '#e8502a',
        glow: true,
    });
    addWords(pieces, sign, 'INVASION', {
        gap: 0.13,
        base: 1.1,
        height: 0.15,
        colour: '#3f9a52',
        glow: true,
    });
}
