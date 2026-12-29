import type { Flat } from '../map/types';

type Brush = CanvasRenderingContext2D;
type Line = readonly (readonly [x: number, z: number])[];

const [PLUM, ROSE, SAGE, SAND] = ['#8c7274', '#a58a86', '#8f9f92', '#c2ae98'];

// The street from the bridge over Disneyland Drive to the plaza between the parks.
const STREET: Line = [
    [-50.8, 0.55],
    [-47.9, 0.3],
    [-44.7, -0.05],
    [-42.5, -0.35],
    [-40.6, -0.6],
    [-38.4, -0.6],
];
const RING = { x: -36.4, z: 0.4, radius: 1.62 } as const;
const EAST: Line = [
    [-35, 1],
    [-33.6, 1.7],
    [-32.6, 2.7],
    [-31, 3.9],
    [-29, 4.35],
    [-26.8, 4.6],
    [-24.8, 4.5],
    [-21.5, 4],
    [-18, 3.4],
    [-14.4, 2.75],
];
// Ribbons of paler stone that wander from side to side.
const RIBBONS: readonly (readonly [line: Line, colour: string])[] = [
    [STREET.map(([x, z], i) => [x, z + (i % 2 ? 0.3 : -0.28)]), SAGE],
    [STREET.map(([x, z], i) => [x, z + (i % 2 ? -0.3 : 0.25)]), SAND],
    [EAST.map(([x, z], i) => [x, z + (i % 2 ? 0.26 : -0.3)]), SAGE],
    [EAST.map(([x, z], i) => [x, z + (i % 2 ? -0.32 : 0.2)]), SAND],
];

const PALE_BLUE = '#93a8c4';
const [ASPHALT, CONCRETE, PALE, YARD] = ['#5a5c5f', '#aaa396', '#b0ada7', '#bcae98'];

// Yards, terraces and squares, each as its colour and the corners that go round it.
export const DOWNTOWN_GROUNDS: readonly (readonly [colour: string, corners: Flat])[] = [
    // Below the parking structures, and the lanes that lead to them
    [
        ASPHALT,
        [
            -84.2, -78.2, -49.2, -78.2, -49.2, -61, -58.1, -61, -58.1, -42.3, -83.2, -42.3, -83.2,
            -59.9, -84.2, -59.9,
        ],
    ],
    [ASPHALT, [-48.8, -73.3, -43.6, -73.3, -47.2, -66, -48.8, -66]],
    // The trams' plaza, in bands of grey and pale blue
    [CONCRETE, [-58.1, -59.9, -52.3, -59.9, -51.9, -56, -52.6, -47, -53.4, -44.8, -58.1, -44.8]],
    ...[-59.2, -57.1, -54.9, -52.6, -50.4, -48.1].map(
        (z) => [PALE_BLUE, [-57, z, -52.6, z, -52.6, z + 1, -57, z + 1]] as const,
    ),
    // The car park and the service ways round the bowling alley and the curved shops
    [ASPHALT, [-42, -10.5, -36.9, -10.5, -37.2, -8.3, -36.8, -7.2, -40.4, -6.5, -42, -6.9]],
    [CONCRETE, [-37.1, -3.4, -33.7, -4.6, -33.2, -3, -32, -1.5, -34, -2.4, -36.4, -3.2]],
    // The building site, the yard behind the Creole restaurant, and the alley beside it
    [CONCRETE, [-44.6, -6, -41.6, -6, -41.1, -4.4, -42.6, -2.2, -42.95, -1.35, -44.6, -1.35]],
    [CONCRETE, [-43.7, 2.9, -40.9, 2.9, -40.9, 4, -43.4, 4]],
    [PLUM, [-41.05, 0.6, -40.3, 0.6, -40.2, 3.8, -41.05, 3.8]],
    ['#59693c', [-43.2, 4, -41.9, 4, -41.9, 9.2, -42.9, 9.2]],
    // Plum paving where the street widens before the lawn, at the hut and round the fountain
    [
        PLUM,
        [
            -42.95, -1.35, -42.6, -2.2, -41.9, -2.72, -40.4, -2.78, -39.4, -2.7, -38.6, -1, -42.5,
            -0.8,
        ],
    ],
    ['#9ba096', [-41.9, -2.5, -41, -2.78, -40.1, -2.6, -40, -1.9, -40.7, -1.5, -41.7, -1.7]],
    [PLUM, [-51, -0.7, -50.6, -1.6, -48.9, -1.35, -47.9, -1.1, -47.9, 0, -51, 0.6]],
    [PLUM, [-34.6, 0.2, -33.2, 0.45, -32.7, -0.4, -31.9, 0.2, -31.8, 1.6, -33, 2.2, -34.6, 1.4]],
    [ASPHALT, [-44.6, 3.05, -43.7, 3.05, -43.2, 5, -43.05, 9.4, -44, 9.4, -44.5, 5.5]],
    // The square of the western end, with the walk north to the hotel's gardens
    [
        PALE,
        [
            ...[-58.3, -7, -56.9, -7, -56.8, -0.6, -52.5, -0.5, -51.3, 0.2, -51.3, 2.6, -53.9, 3],
            ...[-53.9, 12.4, -61.4, 12.4, -61.3, 4, -63.9, 3.2, -63.9, 0.6, -58.3, 0.5],
        ],
    ],
    // Its joints, the two dark bands that sweep to the stage, and the turf before the stage
    ...Array.from({ length: 12 }, (_, i) => -62.6 + i * 0.72).map(
        (x) => ['#97958f', [x, 0.8, x + 0.035, 0.8, x + 0.035, 3.3, x, 3.3]] as const,
    ),
    [
        '#707276',
        [
            -58.75, 0.7, -57.4, 1.18, -55.4, 1.9, -55.2, 3.3, -55.42, 3.3, -55.6, 2.06, -57.5, 1.32,
            -58.75, 0.86,
        ],
    ],
    ['#8a8b8c', [-57.3, -1, -57.05, -1, -56.95, 0.45, -54.9, 1.4, -54.98, 1.54, -57.1, 0.56]],
    ['#42603a', [-57.15, 3.3, -55.42, 3.3, -55.42, 4.8, -55.75, 5.8, -56.3, 7, -57.15, 7.3]],
    ['#7b7d80', [-55.2, 5.9, -54.7, 5.4, -54.5, 5.6, -56.9, 8.1, -57.6, 9.3, -57.8, 9.1, -57, 7.9]],
    // The yard behind the food hall, and the brick shop's
    [
        YARD,
        [
            ...[-51.5, 5.3, -50.5, 5.3, -50, 6.5, -49.3, 8, -49.2, 9.2, -49.7, 10.4],
            ...[-49.5, 12.2, -54, 12.2, -54, 9.3, -51.5, 9.3],
        ],
    ],
    [CONCRETE, [-51, 3, -48.9, 3, -49, 4.9, -50.3, 4.9]],
    // The restaurants' terraces beside the hotel
    ['#9b8b7c', [-28, 1.3, -26.6, 1.4, -26, 3.2, -27.4, 4.3, -28.4, 3.4]],
    [PLUM, [-33, 4, -32.6, 3.6, -31.7, 4.2, -28.4, 4.8, -28.4, 5.25, -32.9, 5.25]],
    // The dark turf where people sit under red parasols
    ['#43603a', [-41.5, -6.3, -40.35, -6.3, -39.95, -3.7, -40.5, -2.75, -41.9, -2.7, -41.05, -4.4]],
];

const YARD_WALK: Line = [
    [-50.3, 6.2],
    [-49.45, 7.9],
    [-49.35, 9],
    [-49.8, 10.3],
];

function curve(brush: Brush, line: Line, width: number, colour: string): void {
    const [first = [0, 0]] = line;
    brush.beginPath();
    brush.moveTo(...first);
    line.slice(1).forEach(([x, z], i) => {
        const [nx, nz] = line[i + 2] ?? [x, z];
        brush.quadraticCurveTo(x, z, (x + nx) / 2, (z + nz) / 2);
    });
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

function paintGrounds(brush: Brush): void {
    for (const [colour, corners] of DOWNTOWN_GROUNDS) {
        brush.beginPath();
        for (let i = 0; i < corners.length; i += 2)
            brush.lineTo(corners[i] ?? 0, corners[i + 1] ?? 0);
        brush.fillStyle = colour;
        brush.fill();
    }
    curve(brush, YARD_WALK, 0.26, '#d6cab5');
}

// Plum and rose paving with winding ribbons, drawn before the planting beds that stand in it.
export function paintDowntown(brush: Brush): void {
    paintGrounds(brush);
    curve(brush, STREET, 1.5, PLUM);
    curve(brush, EAST, 1.35, PLUM);
    brush.beginPath();
    brush.arc(RING.x, RING.z, RING.radius, 0, 7);
    brush.fillStyle = PLUM;
    brush.fill();
    curve(brush, STREET, 0.6, ROSE);
    curve(brush, EAST, 0.55, ROSE);
    RIBBONS.forEach(([line, colour]) => curve(brush, line, 0.09, colour));
    brush.beginPath();
    brush.arc(RING.x, RING.z, 1.34, 0, 7);
    brush.lineWidth = 0.1;
    brush.strokeStyle = SAND;
    brush.stroke();
}
