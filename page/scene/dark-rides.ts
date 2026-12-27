import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Shape,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import { around, type Pieces, type Put } from './pieces';
import { addTimber } from './timber';

type Spot = readonly [x: number, z: number];
type Outline = readonly (readonly [x: number, y: number])[];

const [WHITE, CREAM, TIMBER, GOLD, DARK] = ['#f2ede0', '#efe0b8', '#4e3b2e', '#c9a04a', '#1d1713'];
const [BRICK, COPING, SLATE, SHINGLE] = ['#b5814f', '#cdbf9f', '#6c8083', '#7f7461'];

// Something flat with a shaped outline, standing upright and facing out.
function plate(outline: Outline, thick: number): ExtrudeGeometry {
    const shape = new Shape();
    outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    return new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
}
const archway = (wide: number, tall: number, pointed = 0): Outline => [
    [-wide / 2, 0],
    [wide / 2, 0],
    ...Array.from({ length: 9 }, (_, i) => {
        const angle = (i / 8) * Math.PI;
        const x = (Math.cos(angle) * wide) / 2;
        const rise = Math.sin(angle) * (wide / 2) * (1 + pointed);
        return [x, tall - (wide / 2) * (1 + pointed) + rise] as const;
    }),
];

function addLantern(put: Put, x: number, y: number, z: number): void {
    put(new BoxGeometry(0.03, 0.05, 0.03), '#ffca70', [x, y, z]);
    put(new ConeGeometry(0.03, 0.035, 4), DARK, [x, y + 0.042, z]);
    put(new BoxGeometry(0.012, 0.012, 0.06), DARK, [x, y + 0.03, z - 0.03]);
}

// The stone gatehouse, with its half-timbered lookout hanging out over the arch.
function addSnowWhite(put: Put): void {
    put(new BoxGeometry(0.52, 0.74, 0.3), '#b3988e', [0, 0.37, 0.05]);
    const stones = ['#7791b8', '#6e6e8a', '#c3a89c', '#8f7a78'];
    for (let i = 0; i < 26; i++) {
        const [x, y] = [((i * 0.618) % 1) * 0.46 - 0.23, 0.06 + ((i * 0.381) % 1) * 0.62];
        if (Math.abs(x) < 0.17 && y < 0.55) continue;
        put(new BoxGeometry(0.075, 0.045, 0.012), stones[i % 4] ?? BRICK, [x, y, 0.203]);
    }
    put(plate(archway(0.36, 0.45), 0.03), '#c9b0a4', [0, 0, 0.19]);
    put(plate(archway(0.26, 0.38), 0.036), DARK, [0, 0, 0.19]);
    // The arched name board, with a rose at its top and either end
    const board = new TorusGeometry(0.235, 0.03, 4, 14, Math.PI * 0.72);
    put(board.rotateZ(Math.PI * 0.14).scale(1, 1, 0.5), CREAM, [0, 0.29, 0.215]);
    const letters = new TorusGeometry(0.235, 0.01, 4, 14, Math.PI * 0.5);
    put(letters.rotateZ(Math.PI * 0.25), GOLD, [0, 0.29, 0.225]);
    put(new SphereGeometry(0.035, 8, 5).scale(1, 1, 0.4), '#e2cfa0', [0, 0.565, 0.22]);
    for (const x of [-0.24, 0.24]) addLantern(put, x, 0.34, 0.26);
    around(8, (angle) => {
        const at = [Math.sin(angle) * 0.27, 0.72, 0.06 + Math.cos(angle) * 0.24] as const;
        put(new BoxGeometry(0.05, 0.08, 0.05), '#a08a7c', at);
    });
    put(new CylinderGeometry(0.37, 0.35, 0.36, 8), '#e9dcc0', [0, 0.94, 0.05]);
    for (const y of [0.77, 0.93, 1.11])
        put(new CylinderGeometry(0.385, 0.385, 0.028, 8), '#9a6a36', [0, y, 0.05]);
    around(16, (angle, i) => {
        const [x, z] = [Math.sin(angle) * 0.365, 0.05 + Math.cos(angle) * 0.365];
        addTimber(put, '#9a6a36', [x, 0.76, z], [x, 1.12, z], 0.024);
        if (i % 2) put(new BoxGeometry(0.06, 0.12, 0.06), '#2c3038', [x * 0.97, 1.01, z * 0.97]);
    });
    // One tall gothic window breaks the roof
    put(plate(archway(0.19, 0.62, 0.7), 0.04), '#9a6a36', [0, 0.76, 0.38]);
    put(plate(archway(0.14, 0.55, 0.7), 0.05), '#39424e', [0, 0.79, 0.38]);
    put(new ConeGeometry(0.47, 0.62, 8), '#6f706c', [0, 1.43, 0.05]);
    addTimber(put, DARK, [0, 1.7, 0.05], [0, 1.9, 0.05], 0.012);
}

// A puppet theatre in the gable, under heavy carved beams.
function addPinocchio(put: Put): void {
    const [half, eave, peak] = [0.36, 0.52, 1.06];
    const gable = [
        [-half, 0],
        [half, 0],
        [half, eave],
        [0, peak],
        [-half, eave],
    ] as const;
    put(plate(gable, 0.1), '#c8372f', [0, 0, 0]);
    put(new BoxGeometry(half * 2.1, 0.05, 0.1), TIMBER, [0, 0.4, 0.1]);
    put(plate(archway(0.42, 0.3), 0.02), '#8f1f22', [0, 0.42, 0.095]);
    put(new BoxGeometry(0.2, 0.11, 0.012), '#4f8a7a', [0, 0.48, 0.118]);
    put(new SphereGeometry(0.022, 7, 5), '#f0c23a', [0, 0.51, 0.13]);
    // White scallops frame the stage
    for (const [x, y, size] of [
        [-0.2, 0.52, 0.1],
        [0.2, 0.52, 0.1],
        [0, 0.68, 0.085],
    ] as const)
        put(new TorusGeometry(size, 0.016, 4, 10, Math.PI), WHITE, [x, y, 0.105]);
    put(plate(archway(0.13, 0.09), 0.012), '#4f86b8', [0, 0.67, 0.1]);
    for (const side of [-1, 1]) {
        const panel = [
            [side * 0.27, 0.5],
            [side * 0.27, 0.6],
            [side * 0.13, 0.74],
            [side * 0.13, 0.66],
        ] as const;
        put(plate(side > 0 ? panel : panel.toReversed(), 0.012), '#4f86b8', [
            side * 0.02,
            0.05,
            0.1,
        ]);
        addTimber(
            put,
            TIMBER,
            [side * (half + 0.1), eave - 0.12, 0.16],
            [0, peak + 0.05, 0.16],
            0.05,
        );
        // The roof runs back over the show building
        const slope = new BoxGeometry(0.72, 0.045, 0.62);
        put(slope, '#6b5140', [side * 0.23, (eave + peak) / 2 - 0.01, -0.13], (roof) => {
            roof.rotation.z = -side * Math.atan2(peak - eave + 0.12, half + 0.1);
        });
        addLantern(put, side * 0.3, 0.34, 0.2);
        put(new BoxGeometry(0.16, 0.3, 0.02), '#3c2c22', [side * 0.17, 0.16, 0.1]);
    }
    put(new BoxGeometry(0.12, 0.1, 0.012), '#4f86b8', [0, 0.86, 0.1]);
}

// A long shingled roof over the queue, with crooked dormers and flower boxes.
function addPeterPan(put: Put): void {
    const wide = 1.5;
    const lean = (piece: { rotation: { x: number } }) => {
        piece.rotation.x = 0.62;
    };
    put(new BoxGeometry(wide, 0.03, 0.5), SHINGLE, [0, 0.47, 0.13], lean);
    for (let row = 0; row < 5; row++)
        put(
            new BoxGeometry(wide + 0.02, 0.012, 0.02),
            '#665b4a',
            [0, 0.355 + row * 0.062, 0.3 - row * 0.087],
            lean,
        );
    for (let x = -0.7; x <= 0.71; x += 0.28) {
        addTimber(put, TIMBER, [x, 0, 0.29], [x, 0.36, 0.29], 0.025);
        addTimber(put, TIMBER, [x, 0.26, 0.29], [x + 0.08, 0.35, 0.29], 0.015);
        put(new BoxGeometry(0.2, 0.26, 0.02), DARK, [x + 0.14, 0.15, 0.02]);
    }
    for (const [x, colour, high] of [
        [-0.46, '#c5cdb4', 0.2],
        [-0.12, '#5d9a92', 0.13],
        [0.34, '#c5cdb4', 0.2],
    ] as const) {
        const front = [
            [-0.11, 0],
            [0.11, 0],
            [0.11, high * 0.6],
            [0, high * 1.6],
            [-0.11, high * 0.6],
        ] as const;
        put(plate(front, 0.2), colour, [x, 0.5, 0.02]);
        put(new BoxGeometry(0.08, 0.09, 0.012), '#2c3038', [x, 0.57, 0.226]);
        put(new BoxGeometry(0.13, 0.026, 0.04), '#c23a4a', [x, 0.515, 0.24]);
        for (const side of [-1, 1]) {
            addTimber(
                put,
                TIMBER,
                [x + side * 0.15, 0.49 + high * 0.45, 0.24],
                [x, 0.53 + high * 1.6, 0.24],
                0.022,
            );
            put(
                new BoxGeometry(0.21, 0.02, 0.26),
                SHINGLE,
                [x + side * 0.07, 0.515 + high * 1.1, 0.1],
                (roof) => {
                    roof.rotation.z = -side * Math.atan2(high, 0.11);
                },
            );
        }
    }
    // A small galleon over the way in
    put(new SphereGeometry(0.075, 8, 5).scale(1.5, 0.6, 0.6), '#8a5a34', [0.62, 0.3, 0.4]);
    for (const [x, size] of [
        [0.57, 0.08],
        [0.66, 0.095],
    ] as const) {
        put(new BoxGeometry(size, size, 0.008), WHITE, [x, 0.39, 0.4]);
        addTimber(put, TIMBER, [x, 0.3, 0.4], [x, 0.47, 0.4], 0.007);
    }
    addTimber(put, DARK, [0.62, 0.52, 0.4], [0.62, 0.52, 0.2], 0.01);
}

// Toad Hall: a stepped gable of brick round a pointed arch, with J. Thaddeus in his niche.
function addToadHall(put: Put): void {
    const steps = [
        [0.36, 0.62],
        [0.26, 0.76],
        [0.17, 0.88],
        [0.09, 0.99],
    ] as const;
    for (const [i, [half, top]] of steps.entries()) {
        const foot = steps[i - 1]?.[1] ?? 0;
        put(new BoxGeometry(half * 2, top - foot, 0.14), BRICK, [0, (top + foot) / 2, 0.06]);
        put(new BoxGeometry(half * 2 + 0.05, 0.035, 0.18), COPING, [0, top, 0.06]);
    }
    put(plate(archway(0.36, 0.42, 0.25), 0.03), COPING, [0, 0, 0.125]);
    put(plate(archway(0.27, 0.36, 0.25), 0.036), DARK, [0, 0, 0.125]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.12, 0.27, 0.014), '#5a2f20', [side * 0.17, 0.14, 0.2], (door) => {
            door.rotation.y = side * 0.9;
        });
        put(new BoxGeometry(0.05, 0.6, 0.05), COPING, [side * 0.33, 0.3, 0.14]);
        addLantern(put, side * 0.24, 0.3, 0.22);
    }
    const banner = new TorusGeometry(0.21, 0.026, 4, 12, Math.PI * 0.64);
    put(banner.rotateZ(Math.PI * 0.18).scale(1, 1, 0.5), '#d8c49a', [0, 0.27, 0.17]);
    put(new SphereGeometry(0.045, 8, 5).scale(0.8, 1, 0.4), '#8a4a3a', [0, 0.51, 0.17]);
    // The statue in its niche
    put(plate(archway(0.15, 0.21), 0.02), COPING, [0, 0.6, 0.125]);
    put(plate(archway(0.11, 0.18), 0.026), '#4a4038', [0, 0.61, 0.125]);
    put(new CylinderGeometry(0.02, 0.032, 0.08, 7), '#a89c86', [0, 0.65, 0.155]);
    put(new SphereGeometry(0.026, 7, 5).scale(1.25, 0.85, 1), '#a89c86', [0, 0.705, 0.155]);
}

// The tall bay window and steep slate gable at the south end of Toad Hall.
function addToadWing(put: Put): void {
    put(new CylinderGeometry(0.17, 0.17, 0.3, 6), '#e4d8ba', [0, 0.27, 0.04]);
    around(6, (angle) => {
        const [x, z] = [Math.sin(angle), Math.cos(angle)];
        put(
            new BoxGeometry(0.11, 0.2, 0.012),
            '#39424e',
            [x * 0.149, 0.29, 0.04 + z * 0.149],
            (pane) => {
                pane.rotation.y = angle;
            },
        );
    });
    put(new ConeGeometry(0.22, 0.15, 6), SLATE, [0, 0.5, 0.04]);
    put(
        plate(
            [
                [-0.24, 0],
                [0.24, 0],
                [0, 0.46],
            ],
            0.05,
        ),
        BRICK,
        [0, 0.56, 0.02],
    );
    for (const side of [-1, 1])
        addTimber(put, '#5a3f30', [side * 0.29, 0.5, 0.1], [0, 1.06, 0.1], 0.04);
    put(new BoxGeometry(0.07, 0.11, 0.012), '#39424e', [0, 0.7, 0.072]);
}

// Barley-twist and square chimneys, which no two of are alike.
function addTwistedChimney(put: Put, high: number): void {
    put(new BoxGeometry(0.1, 0.06, 0.1), COPING, [0, high - 0.3, 0]);
    for (let i = 0; i < 7; i++)
        put(
            new BoxGeometry(0.066, 0.04, 0.066),
            i % 2 ? '#a8694c' : '#c08a60',
            [0, high - 0.25 + i * 0.036, 0],
            (turn) => {
                turn.rotation.y = i * 0.35;
            },
        );
    put(new CylinderGeometry(0.06, 0.045, 0.04, 8), COPING, [0, high + 0.01, 0]);
}

// Casey Jr.'s crooked ticket house, with its painted board.
export function addCaseyStation(put: Put): void {
    put(new BoxGeometry(0.34, 0.34, 0.3), '#c4525c', [0, 0.17, 0]);
    for (const x of [-0.17, 0, 0.17]) put(new BoxGeometry(0.035, 0.34, 0.32), CREAM, [x, 0.17, 0]);
    for (const x of [-0.085, 0.085]) {
        put(new BoxGeometry(0.11, 0.2, 0.32), '#3f8e8e', [x, 0.19, 0]);
        put(new BoxGeometry(0.08, 0.16, 0.33), '#cfe2e6', [x, 0.19, 0]);
    }
    // Swept eaves under a steep gable each way
    put(new CylinderGeometry(0.17, 0.36, 0.09, 4).rotateY(Math.PI / 4), '#b0694f', [0, 0.38, 0]);
    for (const turn of [0, Math.PI / 2]) {
        const roof = plate(
            [
                [-0.17, 0],
                [0.17, 0],
                [0.02, 0.36],
            ],
            0.32,
        ).translate(0, 0, -0.16);
        put(roof, turn ? '#b0694f' : '#a65f48', [0, 0.41, 0], (piece) => {
            piece.rotation.y = turn;
        });
    }
    put(new SphereGeometry(0.15, 12, 6).scale(1.35, 0.7, 0.14), '#8a2f3a', [0, 0.6, 0.2]);
    put(new SphereGeometry(0.14, 12, 6).scale(1.33, 0.64, 0.17), '#f0d58a', [0, 0.6, 0.2]);
    put(new BoxGeometry(0.2, 0.045, 0.02), '#2f7f80', [0, 0.6, 0.222]);
    for (const x of [-0.07, 0, 0.07])
        put(new BoxGeometry(0.045, 0.03, 0.02), '#e8b23a', [x, 0.612, 0.228]);
    addTimber(put, GOLD, [-0.14, 0.76, 0], [0.16, 0.8, 0], 0.01);
}

// Each front is hung on a line of houses, some of the way along it.
const COURTYARD: Spot = [0.4, -45.6];
interface Front {
    readonly from: Spot;
    readonly to: Spot;
    readonly along: number;
    readonly draw: (put: Put) => void;
}
const FRONTS: readonly Front[] = [
    { from: [-0.6, -44.38], to: [-1.3, -45.12], along: 0.5, draw: addSnowWhite },
    { from: [-1.17, -45.5], to: [-1.67, -47.2], along: 0.32, draw: addPinocchio },
    { from: [0.75, -42.7], to: [1, -44.25], along: 0.5, draw: addPeterPan },
    { from: [1.6, -46.1], to: [2.8, -48], along: 0.17, draw: addToadWing },
    { from: [1.6, -46.1], to: [2.8, -48], along: 0.52, draw: addToadHall },
];
// Old stone where the rows of houses would otherwise show the plain building behind them.
const GAPS: readonly (readonly [Spot, Spot])[] = [
    [
        [1.02, -44.3],
        [1.12, -44.72],
    ],
    [
        [1.32, -45.88],
        [1.62, -46.12],
    ],
    [
        [-1.48, -44.8],
        [-1.42, -45.5],
    ],
];
const TWISTED = [
    [2.05, -46.95, 1.2],
    [2.42, -47.5, 1.25],
    [2.62, -47.72, 1.15],
] as const;

function facing(from: Spot, to: Spot, along: number) {
    const [x, z] = [from[0] + (to[0] - from[0]) * along, from[1] + (to[1] - from[1]) * along];
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const toward = -dz * (COURTYARD[0] - x) + dx * (COURTYARD[1] - z) > 0 ? 1 : -1;
    return { x, z, turn: Math.atan2(-dz * toward, dx * toward), long: Math.hypot(dx, dz) };
}

export function addDarkRides(pieces: Pieces): void {
    for (const { from, to, along, draw } of FRONTS) {
        const { x, z, turn } = facing(from, to, along);
        draw(pieces.group(x, z, 1, { turn }));
    }
    for (const [from, to] of GAPS) {
        const { x, z, turn, long } = facing(from, to, 0.5);
        const put = pieces.group(x, z, 1, { turn });
        put(new BoxGeometry(long + 0.08, 0.72, 0.1), '#a59a8c', [0, 0.36, 0]);
        put(new BoxGeometry(long + 0.12, 0.04, 0.14), '#c0b5a4', [0, 0.74, 0]);
        for (let i = 0; i < 7; i++) {
            const at = [
                ((i * 0.618) % 1) * long - long / 2,
                0.12 + ((i * 0.381) % 1) * 0.5,
                0.05,
            ] as const;
            put(new SphereGeometry(0.07, 5, 4).scale(1, 1, 0.4), '#4f7a42', at);
        }
    }
    for (const [x, z, high] of TWISTED) addTwistedChimney(pieces.group(x, z), high);
}
