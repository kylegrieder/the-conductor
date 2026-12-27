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

export function paintBusBays(brush: Brush): void {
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
}
