import type { Flat } from '../map/types';
import { fill, stroke, type Brush } from './brush';
import { FOUNTAIN } from './toontown-park';

const BRICK = '#a86f62';
// The brick squares of Mickey's Toontown, on the aerial photograph.
const SQUARES: readonly Flat[] = [
    [3, -71.9, 5, -71.9, 5.3, -71.3, 5, -70, 4.2, -69.7, 3.1, -69.2, 2.8, -69.7, 2.9, -71],
    [3.3, -68.7, 4, -69.1, 4.05, -68.4, 4.9, -67.9, 4.4, -67.8, 3.8, -68.2],
    [5.6, -69.9, 6.3, -70.3, 7, -70.2, 7.2, -69.6, 6.9, -69.5, 6.2, -69.7],
    [
        5.8, -67.6, 6.6, -67.75, 7.1, -68.2, 7.8, -68.1, 8.2, -67.5, 9.1, -66.9, 8.7, -66.5, 7.6,
        -67.4, 6.4, -67.5,
    ],
];

// Toontown Drive, along the map's own paths, and the loop past the neighbours' houses.
export const TOON_DRIVE: readonly Flat[] = [
    [
        1.1, -72.3, 1.1, -71.3, 0.6, -70.1, 0.7, -69.5, 1.5, -69.15, 2.5, -69, 3.6, -69.5, 4.5,
        -69.65, 5.2, -69.35, 5.55, -68.7, 5.7, -68.2, 6.1, -67.95, 6.7, -67.95, 7.1, -68.15, 7.25,
        -68.6,
    ],
    [
        0.6, -70.1, 0.45, -70.7, -0.2, -70.95, -1, -70.75, -1.4, -70.3, -1.7, -69.2, -0.7, -68.75,
        0.1, -68.95, 0.7, -69.5,
    ],
];
const [PAVEMENT, KERB, ROAD] = [1, 0.62, 0.54];

// Where people cross, and which way the road runs there.
export const CROSSINGS: readonly (readonly [x: number, z: number, turn: number])[] = [
    [0.64, -69.8, 1.45],
    [3.05, -69.25, 0.43],
    [4.86, -69.5, -0.35],
    [5.56, -68.66, -1.2],
];
function paintCrossing(brush: Brush, [x, z, turn]: (typeof CROSSINGS)[number]): void {
    const [across, down] = [-Math.sin(turn) * 0.25, -Math.cos(turn) * 0.25];
    stroke(brush, [x - across, z - down, x + across, z + down], 0.26, '#ece8de');
}

const FOUNTAIN_RINGS = [
    [0.86, '#a8583f'],
    [0.76, '#b9a88e'],
] as const;

export function paintToontown(brush: Brush): void {
    for (const outline of SQUARES) fill(brush, outline, BRICK);
    for (const [width, colour] of [
        [PAVEMENT, BRICK],
        [KERB, '#c9c2b4'],
        [ROAD, '#77777a'],
    ] as const)
        for (const line of TOON_DRIVE) stroke(brush, line, width, colour);
    brush.save();
    brush.lineCap = 'butt';
    brush.setLineDash([0.045, 0.045]);
    for (const crossing of CROSSINGS) paintCrossing(brush, crossing);
    brush.restore();
    for (const [radius, colour] of FOUNTAIN_RINGS) {
        brush.beginPath();
        brush.arc(FOUNTAIN.x, FOUNTAIN.z, radius, 0, Math.PI * 2);
        brush.fillStyle = colour;
        brush.fill();
    }
}
