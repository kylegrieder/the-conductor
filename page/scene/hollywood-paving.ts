import { PASSING_TRACK, TROLLEY_CURVE } from './trolley-line';

type Brush = CanvasRenderingContext2D;
type Spots = readonly (readonly [x: number, z: number])[];

const [WALK, ROAD, BRICK, EDGE] = ['#c3bbac', '#9a9894', '#a0645a', '#cfc8ba'];
const [PALE, DARK, EARTH, YARD] = ['#999b9c', '#76797c', '#a8896c', '#8c8a86'];

const STRIPE = '#b3b6b6';

const BOULEVARD: Spots = [
    [5, 15.1],
    [10.6, 15.1],
    [11, 14.1],
    [11.8, 14.6],
    [12.1, 15.1],
    [16.8, 15.1],
    [17, 13],
    [18.2, 13],
    [18.2, 21.9],
    [16.7, 21.9],
    [16.7, 17.1],
    [5, 17.1],
];
const ROADWAY: Spots = [
    [6, 15.66],
    [10.4, 15.66],
    [11, 14.5],
    [11.7, 14.8],
    [11.75, 15.66],
    [16.4, 15.62],
    [16.98, 15.2],
    [17, 13.2],
    [17.86, 13.2],
    [17.9, 15.4],
    [18.2, 15.8],
    [18.2, 16.3],
    [17.9, 16.8],
    [17.86, 21.8],
    [17, 21.8],
    [17, 17.1],
    [16.7, 16.5],
    [6, 16.5],
];
const AVENUE: Spots = [
    [17, 21.8],
    [18.1, 21.8],
    [18.3, 22.6],
    [16.2, 24.2],
    [15.3, 25.2],
    [15, 26.6],
    [12.9, 28.8],
    [11.3, 30.2],
    [10.9, 32.2],
    [9.9, 33.9],
    [8.9, 33.7],
    [9.9, 32.3],
    [10.2, 31.4],
    [8.5, 29.6],
    [8.3, 28.4],
    [6.6, 28.9],
    [4.4, 28.9],
    [3.2, 28.1],
    [6.3, 28],
    [8, 27.1],
    [9.4, 26.3],
    [14, 26.5],
    [14.4, 24.7],
];
const COURT: Spots = [
    [7.5, 29.3],
    [8.3, 29.3],
    [8.4, 30.5],
    [9.4, 30.9],
    [9.4, 31.8],
    [7.9, 31.8],
    [7.5, 30.7],
];
const SITE: Spots = [
    [12.55, 30.1],
    [14.7, 31.6],
    [15.6, 29.9],
    [17.4, 31.9],
    [19.4, 32.4],
    [22.8, 34.2],
    [23, 45.7],
    [12.9, 45.7],
    [13.4, 41],
    [12.1, 37.4],
    [12, 34.4],
    [12.3, 34],
    [11.35, 32.3],
    [11.8, 31],
];

// From the round floor to the doors of the test kitchen.
const KITCHEN_WALK: Spots = [
    [12.02, 26.3],
    [12.02, 27.1],
    [11.5, 28.6],
];
export const PLAZA = { x: 11.1, z: 29.2, radius: 0.76 } as const;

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

function stroke(brush: Brush, spots: Spots, width: number, colour: string): void {
    trace(brush, spots);
    brush.lineWidth = width;
    brush.strokeStyle = colour;
    brush.stroke();
}

function paintStripes(brush: Brush): void {
    brush.save();
    trace(brush, AVENUE);
    brush.closePath();
    brush.clip();
    for (let i = 0; i < 95; i++) {
        const along = i * 0.21;
        const from = [-1 + along, 28 + along * 0.12] as const;
        stroke(
            brush,
            [from, [from[0] + 4.2, from[1] - 4.6]],
            i % 3 ? 0.05 : 0.09,
            i % 2 ? DARK : STRIPE,
        );
        stroke(
            brush,
            [from, [from[0] + 5, from[1] + 5.4]],
            i % 3 ? 0.05 : 0.08,
            i % 2 ? DARK : STRIPE,
        );
    }
    brush.restore();
}

const ARROWHEAD: Spots = [
    [0.62, 0],
    [-0.42, 0.4],
    [-0.42, 0.2],
    [-0.14, 0],
    [-0.42, -0.2],
    [-0.42, -0.4],
];
// The round floor at the middle of the campus.
function paintPlaza(brush: Brush): void {
    for (const [share, colour] of [
        [1, '#dcdddb'],
        [0.88, '#8fa0ad'],
        [0.76, '#dcdddb'],
        [0.7, '#5f656b'],
    ] as const) {
        brush.beginPath();
        brush.arc(PLAZA.x, PLAZA.z, PLAZA.radius * share, 0, 7);
        brush.fillStyle = colour;
        brush.fill();
    }
    // A pale arrowhead of our own, where the real floor has the team's emblem
    const { x, z, radius } = PLAZA;
    fill(
        brush,
        ARROWHEAD.map(([along, out]) => [
            x + (along * 0.67 + out * 0.74) * radius,
            z + (along * 0.74 - out * 0.67) * -radius,
        ]),
        '#dcdddb',
    );
}

// The walks that cross lawns on the map: through the stone gateway and the pile of doors.
export function paintOverLawns(brush: Brush): void {
    for (const [spots, width, colour] of [
        [
            [
                [7.72, 29.8],
                [7.78, 30.56],
                [7.8, 31.4],
            ],
            0.42,
            YARD,
        ],
        [
            [
                [14.5, 11],
                [14.5, 9.8],
            ],
            0.36,
            WALK,
        ],
        [
            [
                [16.32, 11],
                [16.32, 9.8],
            ],
            0.36,
            WALK,
        ],
    ] as const)
        stroke(brush, spots, width, colour);
}

export function paintHollywood(brush: Brush): void {
    fill(brush, BOULEVARD, WALK);
    fill(brush, ROADWAY, ROAD);
    const rails = TROLLEY_CURVE.getSpacedPoints(300)
        .filter(({ x }) => x > 6)
        .map(({ x, z }) => [x, z] as const);
    const passing = PASSING_TRACK.getSpacedPoints(30).map(({ x, z }) => [x, z] as const);
    for (const [width, colour] of [
        [0.44, EDGE],
        [0.38, BRICK],
    ] as const) {
        stroke(brush, rails, width, colour);
        stroke(brush, passing, width, colour);
    }
    fill(brush, SITE, EARTH);
    fill(brush, AVENUE, PALE);
    paintStripes(brush);
    for (const [width, colour] of [
        [0.44, '#9c4a3e'],
        [0.3, '#cbb08c'],
    ] as const)
        stroke(brush, KITCHEN_WALK, width, colour);
    fill(brush, COURT, YARD);
    paintPlaza(brush);
}
