import type { Flat } from '../map/types';
import { circle, segments } from './outline';

type Brush = CanvasRenderingContext2D;

const [TERRACE, WALK, SANDSTONE] = ['#aca79e', '#a1958e', '#c0ac96'];
const [HEDGE, SOIL] = ['#4d5a31', '#54473d'];

// The terraces that step down to the bay, from which people watch the shows on the water.
const TERRACES: Flat = [
    -28.55, 34.85, -26.9, 34, -25.6, 33.85, -22.6, 34.7, -20.4, 34.95, -19.4, 35.4, -18.7, 36.3,
    -18.8, 36.8, -21, 37.4, -23.4, 37.4, -25.4, 36.95, -27.6, 36.3, -28.4, 35.6,
];
const LANES: readonly Flat[] = [
    [-24.95, 34.25, -24.5, 34.8, -24.9, 35.9, -25.25, 36.85],
    [-22.3, 34.6, -22.3, 35.7],
];
const HEDGED = 0.38;
// The clipped beds between them, each by its middle line.
const BEDS: readonly Flat[] = [
    [-27.2, 34.78, -26.2, 35.02, -25.25, 35.4],
    [-26.9, 35.76, -26, 36.02, -25.5, 36.28],
    [-25.8, 34.32, -25.05, 34.53],
    [-24.5, 35.62, -23.7, 35.76, -23.05, 35.78],
    [-24.75, 36.44, -23.9, 36.66, -23, 36.86],
    [-24.2, 34.82, -23, 34.96],
    [-21.6, 35.76, -20.9, 35.74, -20.25, 36, -19.7, 36.42],
    [-21.55, 36.85, -21.1, 36.66, -20.6, 36.7],
    [-21.8, 34.89, -20.6, 34.95, -19.65, 35.2, -18.96, 35.8],
];
// The round fountain court, from its rim to its middle.
const COURT = { x: -22.3, z: 36.32 } as const;
const COURT_RINGS = [
    [0.72, SANDSTONE],
    [0.52, '#8b867d'],
    [0.45, '#b9b3a5'],
    [0.27, '#8b867d'],
    [0.23, '#c8c2b2'],
    [0.08, '#77736c'],
] as const;

// The beds and the fountain, which are only painted but which nobody walks on.
export const lagoonBeds = (): readonly Flat[] => [
    circle(COURT.x, COURT.z, COURT_RINGS[2][0]),
    ...BEDS.flatMap((bed) =>
        segments(bed).map(([from, to]) => {
            const side = to
                .clone()
                .sub(from)
                .setLength(HEDGED / 2);
            const corners = [from, to].map(({ x, y }) => [x - side.y, y + side.x]);
            const others = [to, from].map(({ x, y }) => [x + side.y, y - side.x]);
            return [...corners, ...others].flat();
        }),
    ),
];
// The painted sunburst under Golden Zephyr, inside a ring of grey.
const SUNBURST = { x: -30.2, z: 34.8, reach: 1 } as const;
const RAYS = ['#b98a62', '#8e4e48', '#c7a57c', '#5f7c86'] as const;

function line(brush: Brush, flat: Flat, width: number, colour: string): void {
    brush.beginPath();
    for (let i = 0; i < flat.length; i += 2) brush.lineTo(flat[i] ?? 0, flat[i + 1] ?? 0);
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

function disc(brush: Brush, { x, z }: { x: number; z: number }, radius: number, colour: string) {
    brush.beginPath();
    brush.arc(x, z, radius, 0, Math.PI * 2);
    brush.fillStyle = colour;
    brush.fill();
}

function paintSunburst(brush: Brush): void {
    const { x, z, reach } = SUNBURST;
    disc(brush, SUNBURST, reach + 0.2, '#83868a');
    disc(brush, SUNBURST, reach + 0.04, '#55585e');
    const share = (Math.PI * 2) / 24;
    for (let i = 0; i < 24; i++) {
        brush.beginPath();
        brush.moveTo(x, z);
        brush.arc(x, z, reach, i * share, (i + 1) * share);
        brush.closePath();
        brush.fillStyle = RAYS[i % RAYS.length] ?? RAYS[0];
        brush.fill();
    }
}

// Goes over the lawns, because the map draws the beds here as plain grass.
export function paintLagoon(brush: Brush): void {
    brush.beginPath();
    for (let i = 0; i < TERRACES.length; i += 2)
        brush.lineTo(TERRACES[i] ?? 0, TERRACES[i + 1] ?? 0);
    brush.closePath();
    brush.fillStyle = TERRACE;
    brush.fill();
    line(brush, [-28.3, 35.7, -27.5, 36.45, -25.4, 37.1, -23.4, 37.6], 0.36, WALK);
    line(brush, [-21, 37.55, -19.6, 37.25, -18.6, 36.9], 0.3, WALK);
    for (const lane of LANES) line(brush, lane, 0.42, SANDSTONE);
    for (const bed of BEDS) {
        line(brush, bed, HEDGED, HEDGE);
        line(brush, bed, 0.22, SOIL);
    }
    for (const [radius, colour] of COURT_RINGS) disc(brush, COURT, radius, colour);
    paintSunburst(brush);
}
