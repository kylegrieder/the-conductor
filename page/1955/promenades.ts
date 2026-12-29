import type { Flat } from '../map/types';
import { fill, stroke, type Brush } from '../scene/brush';
import { CAR_LANE, RAILS } from '../scene/street-route';

export const ROSE = '#bb7f6b';
const [LAWN, KERB, ROAD, EARTH] = ['#5f8a3e', '#cdb3a2', '#918a80', '#7a5a45'];
const [X, HUB_Z] = [0.4, -33.3];

const mirrored = (outline: Flat): Flat => outline.map((at, i) => (i % 2 ? at : 2 * X - at));

// Half of Town Square's lawns; its flower bed and paths lie between them and their reflections.
const SQUARE: readonly Flat[] = [
    [-1, -12.95, 0.2, -12.95, 0.2, -13.55, -0.3, -13.85, -0.95, -13.5],
    [-0.72, -14, -0.2, -14.15, 0.2, -14.45, 0.2, -14.95, -0.3, -14.75],
];
// The hub's four beds, a quarter of a ring each.
const quarter = (from: number): Flat =>
    [0.2, 0.55, 0.9, 1.25].flatMap((turn) => [
        0.1 + Math.cos(from + turn) * 1.62,
        HUB_Z + Math.sin(from + turn) * 1.62,
    ]);
export const HUB_BEDS: readonly Flat[] = Array.from({ length: 4 }, (_, i) => {
    const from = (i * Math.PI) / 2;
    const near = [1.15, 0.3].flatMap((turn) => [
        0.1 + Math.cos(from + turn) * 0.62,
        HUB_Z + Math.sin(from + turn) * 0.62,
    ]);
    return [...quarter(from), ...near];
});
export const SQUARE_BEDS: readonly Flat[] = SQUARE.flatMap((bed) => [bed, mirrored(bed)]);

function disc(brush: Brush, [x, z]: readonly [number, number], radius: number, colour: string) {
    brush.fillStyle = colour;
    brush.beginPath();
    brush.arc(x, z, radius, 0, 7);
    brush.fill();
}

// The road was plain concrete from kerb to kerb, with the rails laid straight into it.
function paintRoad(brush: Brush): void {
    const lines = [CAR_LANE, RAILS].map((curve) =>
        curve.getSpacedPoints(260).flatMap(({ x, z }) => [x, z]),
    );
    for (const [width, colour] of [
        [0.44, KERB],
        [0.37, ROAD],
    ] as const)
        for (const line of lines) stroke(brush, line, width, colour);
}

export function paintPromenades(brush: Brush): void {
    disc(brush, [0.1, HUB_Z], 2.3, ROSE);
    for (const bed of [...HUB_BEDS, ...SQUARE_BEDS]) fill(brush, bed, LAWN);
    disc(brush, [0.1, HUB_Z], 0.3, LAWN);
    disc(brush, [X, -14], 0.24, EARTH);
    paintRoad(brush);
}

// White hatching on either side of the way in, and the red kerb before the booths.
export function paintForecourt(brush: Brush): void {
    for (const side of [-1, 1])
        for (let i = 0; i < 9; i++) {
            const x = X + side * (3.1 + i * 0.42);
            stroke(brush, [x, -2.2, x + side * 0.5, -3.1], 0.07, '#dcd8cc');
        }
    stroke(brush, [-6.2, -3.4, -3, -3.2, 0.4, -3.15, 3.8, -3.2, 7, -3.4], 0.09, '#b8433a');
}
