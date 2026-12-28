import { CylinderGeometry, TorusGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, rectangle } from './boxes';
import { placed } from './outline';
import type { Pieces, Put } from './pieces';
import { prism } from './shapes';

const [RED, STEEL, WHITE, BLUE, GOLD] = ['#c8202a', '#aab2b6', '#f2f0ea', '#2a4a9a', '#d9a53a'];

export const CART = { x: 8.14, z: 28.57, turn: -0.89 } as const;
const [HALF, DEEP] = [0.17, 0.085];

// A star on a round shield, without the lettering of the real one.
function addShield(put: Put, x: number, y: number, z: number): void {
    [RED, WHITE, BLUE].forEach((colour, i) => {
        const disc = new CylinderGeometry(0.056 - i * 0.015, 0.056 - i * 0.015, 0.008, 14);
        put(disc.rotateX(Math.PI / 2), colour, [x, y, z + i * 0.005]);
    });
    const star = Array.from({ length: 10 }, (_, i) => {
        const [angle, reach] = [(i * Math.PI) / 5, i % 2 ? 0.009 : 0.022];
        return [Math.sin(angle) * reach, -Math.cos(angle) * reach] as const;
    });
    put(prism(star, [0, 0.005]).rotateX(Math.PI / 2), WHITE, [x, y, z + 0.013]);
}

// The shawarma cart: a steel counter under glass, with red posts and a red sign for a roof.
export function addCart(pieces: Pieces): void {
    const { x, z, turn } = CART;
    const put = pieces.group(x, z, 1, { turn });
    addBox(put, STEEL, [-HALF, HALF], [0.025, 0.13], [-DEEP, DEEP]);
    addBox(put, '#dfe4e6', [-HALF - 0.012, HALF + 0.012], [0.13, 0.142], [-DEEP, DEEP + 0.03]);
    addBox(put, '#8fb0ba', [-HALF + 0.02, HALF - 0.02], [0.142, 0.19], [DEEP - 0.02, DEEP - 0.01]);
    for (const side of [-1, 1])
        for (const deep of [-1, 1]) {
            const [px, pz] = [side * (HALF - 0.01), deep * (DEEP - 0.01)];
            addBox(put, RED, [px - 0.011, px + 0.011], [0.142, 0.31], [pz - 0.011, pz + 0.011]);
            const wheel = new CylinderGeometry(0.026, 0.026, 0.014, 9).rotateX(Math.PI / 2);
            put(wheel, '#2b2d2f', [side * 0.11, 0.026, deep * (DEEP + 0.002)]);
        }
    // Meat turning on a spit, which the whole cart is there for
    put(new CylinderGeometry(0.028, 0.014, 0.11, 8), '#9a5a30', [0.08, 0.197, -0.02]);
    addBox(put, RED, [-HALF - 0.03, HALF + 0.03], [0.31, 0.335], [-DEEP - 0.03, DEEP + 0.04]);
    addBox(put, RED, [-HALF, HALF], [0.335, 0.43], [DEEP - 0.01, DEEP + 0.01]);
    const face = DEEP + 0.014;
    addBox(put, WHITE, [-HALF + 0.015, HALF - 0.015], [0.348, 0.417], [DEEP, face], WALL.neon);
    addBox(put, RED, [-0.12, 0.12], [0.386, 0.404], [DEEP, face + 0.004]);
    for (const [i, tall] of [0.012, 0.022, 0.015, 0.027, 0.018, 0.011].entries()) {
        const left = -0.09 + i * 0.03;
        const colour = i % 2 ? GOLD : BLUE;
        addBox(put, colour, [left, left + 0.024], [0.348, 0.352 + tall], [DEEP, face + 0.004]);
    }
    addShield(put, -0.06, 0.077, DEEP + 0.002);
}

// It stands among the kitchen's tables, though no plan shows exactly where.
export const BAR = { x: 9.74, z: 27.04, turn: 0.22 } as const;

// A chocolate bar as long as a car, half out of its wrapper, as if it had been enlarged.
export function addCandyBar(pieces: Pieces): void {
    const { x, z, turn } = BAR;
    const put = pieces.group(x, z, 1, { turn });
    addBox(put, '#c8591c', [-0.25, 0.09], [0, 0.17], [-0.055, 0.055]);
    addBox(put, '#f2b632', [-0.2, 0.03], [0.045, 0.125], [0.05, 0.061]);
    addBox(put, '#7a1f2e', [-0.16, -0.01], [0.068, 0.102], [0.055, 0.067]);
    // The torn end of the wrapper stands up round the chocolate
    addBox(put, '#d9dcdc', [0.08, 0.105], [0, 0.18], [-0.062, 0.062]);
    addBox(put, '#5a3220', [0.1, 0.25], [0, 0.145], [-0.045, 0.045]);
    for (const left of [0.115, 0.185])
        addBox(put, '#6d3f29', [left, left + 0.052], [0.02, 0.157], [-0.038, 0.05]);
    const crimp = new TorusGeometry(0.075, 0.008, 3, 8, Math.PI).rotateY(Math.PI / 2);
    put(crimp, '#a8461a', [-0.25, 0.07, 0]);
}

export function addCampusProps(pieces: Pieces): void {
    addCart(pieces);
    addCandyBar(pieces);
}

export const campusPropFootprints = (): readonly Flat[] => [
    placed(CART, rectangle([-HALF - 0.02, HALF + 0.02], [-DEEP - 0.02, DEEP + 0.04])),
    placed(BAR, rectangle([-0.27, 0.27], [-0.07, 0.07])),
];
