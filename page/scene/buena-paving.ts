import { KIOSK, SITE_WALL } from './esplanade';
import { TROLLEY_CURVE } from './trolley-line';

type Brush = CanvasRenderingContext2D;
type Spots = readonly (readonly [x: number, z: number])[];

const [BROWN, PINK, BAND, SOIL] = ['#9c8478', '#c3a09c', '#cfc1b4', '#a08a6c'];
const [ROAD, WALK, BRICK] = ['#9c948c', '#c4b8a6', '#94695a'];

const EAST_FLANK: Spots = [
    [2.6, -5.2],
    [4.3, -6.4],
    [7, -6.5],
    [8.7, -5.3],
    [8.7, 2.9],
    [6, 3.3],
    [2.6, 3.2],
];
const WEST_FLANK: Spots = [
    [-1.9, -5.2],
    [-4.3, -6.4],
    [-10.9, -6.6],
    [-12.6, -5.4],
    [-12.6, 1.6],
    [-9, 0.8],
    [-4.8, 0.3],
    [-2.6, 0.8],
    [-2.5, 3],
];
const SQUARE: Spots = [
    [-3.3, -5.3],
    [3.9, -5.3],
    [3.2, -2.4],
    [2.6, 0],
    [2.8, 1.8],
    [3.3, 3.1],
    [-2.7, 3.1],
    [-2.2, 1.8],
    [-1.95, 0],
    [-2.4, -2.4],
];
const SITE: Spots = [...SITE_WALL, [-3, 3.9], [-8, 4], [-12.6, 3.6]];
// The road down the middle of Buena Vista Street, and out to the boulevard.
const STREET: Spots = [
    [-1.4, 4.9],
    [1.4, 4.9],
    [1.3, 6.7],
    [0.72, 7.9],
    [0.7, 13],
    [0.5, 14.4],
    [0.1, 15.6],
    [6.4, 15.72],
    [6.4, 16.5],
    [0.2, 16.5],
    [-0.6, 17.6],
    [-1.6, 18.2],
    [-3.2, 17.9],
    [-4, 16.9],
    [-3.9, 15.4],
    [-2.9, 14.45],
    [-1, 14],
    [-0.12, 13],
    [-0.12, 8.2],
    [-0.6, 7.3],
];
const PAVEMENTS: Spots = [
    [-0.5, 7.6],
    [1.15, 7.6],
    [1, 13.2],
    [0.9, 14.6],
    [0.6, 15.5],
    [-1.4, 14.2],
    [-0.8, 13],
    [-0.5, 12.6],
];

function trace(brush: Brush, spots: Spots): void {
    brush.beginPath();
    for (const [x, z] of spots) brush.lineTo(x, z);
}

function fill(brush: Brush, spots: Spots, colour: string): void {
    trace(brush, spots);
    brush.closePath();
    brush.fillStyle = colour;
    brush.fill();
}

// Crossed pale lines, which make the square's diamonds.
function paintDiamonds(brush: Brush): void {
    brush.save();
    trace(brush, SQUARE);
    brush.closePath();
    brush.clip();
    brush.beginPath();
    for (let x = -12; x < 14; x += 0.62) {
        for (const lean of [-5.2, 5.2]) {
            brush.moveTo(x, -5.34);
            brush.lineTo(x + lean, 3.5);
        }
    }
    brush.lineWidth = 0.05;
    brush.strokeStyle = '#b39c8e';
    brush.stroke();
    brush.restore();
    trace(brush, SQUARE);
    brush.closePath();
    brush.lineWidth = 0.14;
    brush.strokeStyle = BAND;
    brush.stroke();
}

export function paintEsplanade(brush: Brush): void {
    fill(brush, EAST_FLANK, PINK);
    fill(brush, WEST_FLANK, PINK);
    fill(brush, SITE, SOIL);
    fill(brush, SQUARE, BROWN);
    paintDiamonds(brush);
    for (const [radius, colour] of [
        [0.95, BAND],
        [0.86, BROWN],
        [0.66, BAND],
    ] as const) {
        brush.beginPath();
        brush.arc(KIOSK.x, KIOSK.z, radius, 0, 7);
        brush.fillStyle = colour;
        brush.fill();
    }
}

export function paintBuenaStreet(brush: Brush): void {
    fill(brush, PAVEMENTS, WALK);
    fill(brush, STREET, ROAD);
    const rails = TROLLEY_CURVE.getSpacedPoints(160).map(({ x, z }) => [x, z] as const);
    for (const [width, colour] of [
        [0.44, WALK],
        [0.38, BRICK],
    ] as const) {
        trace(brush, rails);
        brush.lineWidth = width;
        brush.strokeStyle = colour;
        brush.stroke();
    }
}
