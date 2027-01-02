import type { Flat } from '../map/types';
import { fill, stroke, type Brush } from './brush';

const [PLANKS, SEAMS, SAND, STEPS] = ['#a88e6c', '#8b7356', '#c7b597', '#ded3bd'];

// The middle of the plank walk that follows the south bank of the Rivers of America.
export const PLANK_WALK: readonly (readonly [x: number, z: number])[] = [
    [-24.55, -29.35],
    [-23.55, -28.2],
    [-22.5, -27.3],
    [-21.05, -26.97],
    [-19.75, -26.97],
    [-18.6, -27.18],
    [-17.35, -27.7],
    [-16.2, -28.5],
];
const WIDTH = 0.6;

// The pale terraces above it, from which people watch the shows on the river.
export const TERRACES: readonly Flat[] = [
    [
        -19.55, -25.51, -18.5, -26.3, -17.54, -27.05, -17.32, -26.43, -17.49, -25.84, -18.71,
        -25.34, -19.22, -24.51, -19.47, -25.01,
    ],
    [-21.15, -25.63, -19.55, -25.63, -19.3, -24.51, -20.73, -24.54, -21.15, -25.01],
];

export function paintRiverWalk(brush: Brush): void {
    for (const terrace of TERRACES) {
        fill(brush, terrace, SAND);
        stroke(brush, [...terrace, ...terrace.slice(0, 2)], 0.05, STEPS);
    }
    const line = PLANK_WALK.flat();
    brush.save();
    brush.lineCap = 'butt';
    stroke(brush, line, WIDTH + 0.06, STEPS);
    stroke(brush, line, WIDTH, PLANKS);
    brush.setLineDash([0.025, 0.1]);
    stroke(brush, line, WIDTH, SEAMS);
    brush.restore();
}
