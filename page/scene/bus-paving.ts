import { BUS_ROUTES, type Spot } from './bus-routes';

type Brush = CanvasRenderingContext2D;

const [ASPHALT, CONCRETE, LINE] = ['#5f6163', '#b5b0a4', '#c2a24a'];

// Each bay is as wide as four buses, between one row of shelters and the next.
const BAYS = [
    { west: 21.6, north: -9.85, south: -7.6, circle: [21.6, -9.15] },
    { west: 18.2, north: -7, south: -5.1, circle: [18.2, -6.65] },
    { west: 14.1, north: -4.6, south: -2.8, circle: [14.1, -4.2] },
] as const;
const EAST = 27.1;

function follow(brush: Brush, line: readonly Spot[], width: number, colour: string): void {
    brush.beginPath();
    line.forEach(([x, z]) => brush.lineTo(x, z));
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

// The open asphalt between the monorail and the shelters, where the buses turn.
const YARD = [
    [10.1, -4.6],
    [13.5, -6],
    [17, -7.9],
    [20, -10],
    [22.5, -12],
    [27.1, -12],
    [27.1, -2.1],
    [12.4, -2.1],
    [11, -0.8],
    [11, 1],
    [12, 2.5],
    [10.1, 2.5],
] as const;
// Where guests wait, on red paving with pale ends.
const PLATFORMS = [
    { west: 23.5, east: 25.9, z: -9.75 },
    { west: 20.4, east: 25.8, z: -7.3 },
    { west: 15.8, east: 25.8, z: -4.85 },
    { west: 11.1, east: 26.2, z: -2.45 },
] as const;
const [RED, DIAMOND, PALE] = ['#a5574c', '#c98a6a', '#c9b394'];
const HALF = 0.3;

function paintPlatform(brush: Brush, { west, east, z }: (typeof PLATFORMS)[number]): void {
    brush.fillStyle = RED;
    brush.fillRect(west, z - HALF, east - west, HALF * 2);
    brush.fillStyle = DIAMOND;
    for (let x = west + 0.3; x < east - 1.2; x += 0.6) {
        brush.beginPath();
        brush.moveTo(x - 0.24, z);
        brush.lineTo(x, z - 0.22);
        brush.lineTo(x + 0.24, z);
        brush.lineTo(x, z + 0.22);
        brush.fill();
    }
    brush.fillStyle = PALE;
    brush.fillRect(east - 1, z - HALF, 1, HALF * 2);
}

export function paintBusBays(brush: Brush): void {
    brush.beginPath();
    YARD.forEach(([x, z]) => brush.lineTo(x, z));
    brush.fillStyle = ASPHALT;
    brush.fill();
    BUS_ROUTES.forEach(({ off }) => follow(brush, off, 0.62, ASPHALT));
    brush.fillStyle = ASPHALT;
    brush.fillRect(25.8, BAYS[0].north, EAST - 25.8, BAYS[2].south - BAYS[0].north);
    brush.fillRect(EAST, BAYS[1].north, 1.3, BAYS[2].south - BAYS[1].north);
    for (const { west, north, south } of BAYS) {
        brush.fillRect(west, north, EAST - west, south - north);
    }
    for (const { west, north, south, circle } of BAYS) {
        brush.beginPath();
        brush.arc(circle[0], circle[1], 1.45, 0, 7);
        brush.fillStyle = CONCRETE;
        brush.fill();
        const middle = (north + south) / 2;
        follow(
            brush,
            [
                [west + 2.4, middle],
                [25.5, middle],
            ],
            0.04,
            LINE,
        );
    }
    PLATFORMS.forEach((platform) => paintPlatform(brush, platform));
}
