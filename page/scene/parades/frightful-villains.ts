import {
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import type { Decor } from '../decor/kit';
import { person } from '../parade-figures';
import { around, type Put } from '../pieces';
import { addTimber, type Point } from '../timber';
import { base } from './kit';

const [BLACK, BARK, MOSS, PLUM] = ['#17151c', '#5a4436', '#8aa878', '#5a2a6a'];
const [IRON, STONE, VINE, PURPLE] = ['#c4201a', '#63606e', '#3f7a44', '#7a3ab8'];

// A flat panel between corners given in order, seen from both sides.
function sheet(put: Put, colour: string, corners: readonly Point[]): void {
    const [first, ...rest] = corners;
    if (!first) return;
    const points = rest.slice(1).flatMap((far, i) => {
        const near = rest[i] ?? far;
        return [first, near, far, first, far, near];
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(points.flat()), 3));
    geometry.computeVertexNormals();
    put(geometry, colour, [0, 0, 0]);
}

function candelabrum({ put, bulb }: Decor, [x, y, z]: Point, tall: number): void {
    put(new CylinderGeometry(0.007, 0.012, tall, 6), '#2f4a44', [x, y + tall / 2, z]);
    put(new TorusGeometry(0.02, 0.005, 4, 8, Math.PI), '#2f4a44', [x, y + tall, z], (arms) => {
        arms.rotation.z = Math.PI;
    });
    for (const [dx, up] of [
        [-0.02, 0],
        [0, 0.022],
        [0.02, 0],
    ] as const) {
        put(new CylinderGeometry(0.006, 0.006, 0.03, 5), '#efe4c0', [x + dx, y + tall + up, z]);
    }
    bulb([x, y + tall + 0.045, z], '#ffc061', 1.7);
}

// A carved wooden mask with a long chin and two small horns.
function mask(put: Put, [x, y, z]: Point, size: number, colour: string): void {
    put(new CylinderGeometry(size, size * 0.6, size * 2.4, 7).scale(1, 1, 0.45), colour, [x, y, z]);
    for (const side of [-1, 1]) {
        put(new IcosahedronGeometry(size * 0.24, 0), '#ffe070', [
            x + side * size * 0.38,
            y + size * 0.4,
            z + size * 0.45,
        ]);
        put(
            new ConeGeometry(size * 0.2, size * 0.8, 4),
            '#e8dcc0',
            [x + side * size * 0.6, y + size * 1.45, z],
            (horn) => {
                horn.rotation.z = -side * 0.4;
            },
        );
    }
    put(new BoxGeometry(size * 0.9, size * 0.3, size * 0.2), '#2a9a9a', [
        x,
        y - size * 0.55,
        z + size * 0.34,
    ]);
}

function hangingMoss(put: Put, [x, y, z]: Point, tall: number, colour = MOSS): void {
    put(new ConeGeometry(0.022, tall, 5).rotateX(Math.PI), colour, [x, y - tall / 2, z]);
}

function swampTree(put: Put): void {
    const top: Point = [-0.02, 0.62, -0.22];
    addTimber(put, BARK, [0, 0.08, -0.23], [0.02, 0.38, -0.25], 0.075);
    addTimber(put, BARK, [0.02, 0.37, -0.25], top, 0.055);
    const limbs: readonly (readonly [Point, Point])[] = [
        [
            [0.015, 0.47, -0.24],
            [0.135, 0.62, -0.14],
        ],
        [
            [0.005, 0.54, -0.23],
            [-0.14, 0.66, -0.16],
        ],
        [top, [0.06, 0.74, -0.27]],
        [top, [-0.09, 0.73, -0.27]],
        [
            [0.135, 0.62, -0.14],
            [0.14, 0.5, -0.04],
        ],
    ];
    limbs.forEach(([from, to], i) => {
        addTimber(put, BARK, from, to, 0.028);
        hangingMoss(put, to, 0.17);
        const [fx, fy, fz] = from;
        const [tx, ty, tz] = to;
        const middle: Point = [(fx + tx) / 2, (fy + ty) / 2, (fz + tz) / 2];
        hangingMoss(put, middle, 0.14, i % 2 ? '#b89ab0' : MOSS);
        put(new IcosahedronGeometry(0.045, 0).scale(1, 0.6, 1), '#46684a', to);
    });
}

// An original swamp conjurer in a teal coat, with a plumed wide hat and a lantern staff.
function conjurer({ put, bulb }: Decor, [x, y, z]: Point): void {
    person(put, [x, y, z], { coat: '#1f7a72', legs: '#e8dcc0', skin: '#8a5a44', size: 1.25 });
    put(new CylinderGeometry(0.058, 0.058, 0.008, 9), '#3a2048', [x, y + 0.275, z]);
    put(new CylinderGeometry(0.024, 0.028, 0.026, 8), '#3a2048', [x, y + 0.29, z]);
    put(new ConeGeometry(0.014, 0.075, 4), '#ff5a9a', [x - 0.032, y + 0.32, z], (plume) => {
        plume.rotation.z = 0.7;
    });
    addTimber(put, '#c99a2e', [x + 0.07, y, z + 0.02], [x + 0.075, y + 0.33, z + 0.02], 0.007);
    put(new IcosahedronGeometry(0.018, 0), '#7aff6a', [x + 0.075, y + 0.345, z + 0.02]);
    bulb([x + 0.075, y + 0.345, z + 0.035], '#7aff6a', 2);
}

export function swampConjurer(decor: Decor): void {
    const { put, bulb } = decor;
    base(put, 0.76, 0.35, 0.05, '#3a2a44', '#6a5a3a');
    for (const [radius, y, z] of [
        [0.15, 0.085, 0.2],
        [0.12, 0.115, 0.17],
    ] as const)
        put(new CylinderGeometry(radius, radius + 0.01, 0.03, 14), PLUM, [0, y, z]);
    put(new CylinderGeometry(0.11, 0.125, 0.14, 12), '#4a2a62', [0, 0.14, -0.02]);
    put(new CylinderGeometry(0.122, 0.122, 0.016, 12), '#8a6a3a', [0, 0.214, -0.02]);
    swampTree(put);
    put(new BoxGeometry(0.1, 0.17, 0.02), '#a0222a', [0, 0.3, -0.1]);
    conjurer(decor, [0, 0.222, 0.005]);
    for (const side of [-1, 1]) {
        mask(put, [side * 0.1, 0.17, 0.14], 0.044, side > 0 ? '#d8302a' : '#2a9a9a');
        mask(put, [side * 0.125, 0.16, -0.14], 0.036, side > 0 ? '#2a5ac0' : '#d8602a');
        candelabrum(decor, [side * 0.145, 0.06, 0.25], 0.23);
        candelabrum(decor, [side * 0.13, 0.06, -0.33], 0.29);
        for (let i = 0; i < 6; i++) {
            const colour = i % 3 ? MOSS : '#b89ab0';
            hangingMoss(put, [side * 0.16, 0.1, 0.27 - i * 0.12], 0.055 + (i % 2) * 0.025, colour);
        }
        bulb([side * 0.14, 0.1, 0.05], '#4aff6a', 1.2);
        bulb([side * 0.11, 0.09, 0.35], '#c060ff', 1.1);
    }
    mask(put, [0.08, 0.64, -0.17], 0.03, '#2a5ac0');
    mask(put, [-0.09, 0.67, -0.18], 0.027, '#d8302a');
    bulb([0, 0.45, -0.18], '#7aff6a', 1.5);
}

// A tentacle that runs out along the ground and curls up at its tip, with lit suckers.
function tentacle({ put, bulb }: Decor, angle: number): void {
    const at = (out: number, y: number, turn = 0): Point => [
        Math.sin(angle + turn) * out * 1.25,
        y,
        Math.cos(angle + turn) * out,
    ];
    const path = [
        at(0.03, 0.13),
        at(0.07, 0.05),
        at(0.11, 0.028),
        at(0.128, 0.065, 0.12),
        at(0.11, 0.112, 0.24),
    ];
    path.slice(1).forEach((to, i) => {
        const from = path[i] ?? to;
        const [x, y, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
        const thick = 0.028 - i * 0.0055;
        const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
        const tube = new CylinderGeometry(thick - 0.0055, thick, long + thick * 0.6, 6);
        put(tube.rotateX(Math.PI / 2), '#3a2a70', [x, y, z], (piece) => piece.lookAt(...to));
        put(new IcosahedronGeometry(thick * 0.45, 0), '#5affc0', [x, y + thick, z]);
        if (i === 2) bulb([x, y + thick + 0.008, z], '#4affb0', 1);
    });
}

// An original deep-sea witch with coral fins for hair and an anglerfish lure.
export function seaWitch(decor: Decor): void {
    const { put, bulb } = decor;
    around(6, (angle) => tentacle(decor, angle + Math.PI / 6));
    put(new CylinderGeometry(0.032, 0.064, 0.17, 10), '#2a2458', [0, 0.11, 0]);
    put(new CylinderGeometry(0.04, 0.028, 0.08, 8), '#1f5a62', [0, 0.23, 0]);
    put(new SphereGeometry(0.043, 9, 7), '#9ad8b0', [0, 0.31, 0.008]);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.014, 0.008, 0.008), '#ffe070', [side * 0.015, 0.318, 0.05]);
        addTimber(put, '#9ad8b0', [side * 0.035, 0.255, 0], [side * 0.1, 0.235, 0.04], 0.016);
    }
    put(new BoxGeometry(0.026, 0.008, 0.008), '#b02a4a', [0, 0.292, 0.048]);
    for (let i = -2; i <= 2; i++) {
        const angle = i * 0.55;
        put(
            new ConeGeometry(0.017, 0.085, 4),
            '#ff7a62',
            [Math.sin(angle) * 0.055, 0.315 + Math.cos(angle) * 0.055, -0.012],
            (fin) => {
                fin.rotation.z = -angle;
                fin.scale.z = 0.5;
            },
        );
    }
    addTimber(put, '#1f5a62', [0, 0.35, 0.01], [0, 0.445, 0.035], 0.008);
    addTimber(put, '#1f5a62', [0, 0.445, 0.035], [0, 0.425, 0.085], 0.006);
    put(new IcosahedronGeometry(0.016, 1), '#d8ff7a', [0, 0.412, 0.09]);
    bulb([0, 0.412, 0.108], '#d8ff7a', 2.2);
}

function skull(put: Put, [x, y, z]: Point, size: number): void {
    put(new IcosahedronGeometry(size, 1), '#e8d8d0', [x, y, z]);
    put(new BoxGeometry(size, size * 0.7, size), '#e8d8d0', [x, y - size * 0.8, z + size * 0.2]);
    for (const side of [-1, 1])
        put(new IcosahedronGeometry(size * 0.3, 0), BLACK, [
            x + side * size * 0.4,
            y,
            z + size * 0.85,
        ]);
}

// A run of gothic railing along one side, with a web hung in every other bay.
function railing(put: Put, x: number, from: number, to: number, y: number): void {
    const bays = Math.round((to - from) / 0.09);
    const wide = (to - from) / bays;
    for (let i = 0; i <= bays; i++)
        put(new BoxGeometry(0.012, 0.13, 0.012), IRON, [x, y + 0.065, from + i * wide]);
    for (const up of [0.012, 0.128])
        addTimber(put, IRON, [x, y + up, from], [x, y + up, to], 0.012);
    for (let i = 0; i < bays; i++) {
        const [a, b] = [from + i * wide, from + (i + 1) * wide];
        const mid: Point = [x, y + 0.122, (a + b) / 2];
        addTimber(put, IRON, [x, y + 0.055, a], mid, 0.007);
        addTimber(put, IRON, [x, y + 0.055, b], mid, 0.007);
        if (i % 2) continue;
        for (const [dz, dy] of [
            [a, 0.012],
            [b, 0.012],
            [(a + b) / 2, 0.012],
        ] as const)
            addTimber(put, '#e84a3a', mid, [x, y + dy, dz], 0.004);
    }
}

function turret({ put, bulb }: Decor, [x, y, z]: Point, tall: number, colour: string): void {
    put(new CylinderGeometry(0.026, 0.03, tall, 7), colour, [x, y + tall / 2, z]);
    put(new CylinderGeometry(0.034, 0.034, 0.018, 7), colour, [x, y + tall, z]);
    put(new ConeGeometry(0.034, 0.1, 7), '#8a7a3a', [x, y + tall + 0.059, z]);
    put(new BoxGeometry(0.014, 0.03, 0.006), '#ffb850', [x, y + tall * 0.72, z + 0.028]);
    bulb([x, y + tall * 0.72, z + 0.038], '#ffb850', 1.3);
}

// An original countess in an emerald coat and a tall plumed hat.
function countess(put: Put, [x, y, z]: Point): void {
    const coat = '#1f8a5a';
    put(new ConeGeometry(0.056, 0.17, 9), coat, [x, y + 0.085, z]);
    person(put, [x, y + 0.03, z], { coat, gown: coat, hair: '#c8702a', size: 1.15 });
    put(new TorusGeometry(0.027, 0.014, 5, 9), '#f0ece4', [x, y + 0.213, z], (fur) => {
        fur.rotation.x = Math.PI / 2;
    });
    put(new CylinderGeometry(0.048, 0.048, 0.008, 9), BLACK, [x, y + 0.282, z]);
    put(new CylinderGeometry(0.022, 0.026, 0.035, 8), BLACK, [x, y + 0.302, z]);
    put(new ConeGeometry(0.014, 0.085, 4), '#ffd23a', [x + 0.028, y + 0.34, z], (plume) => {
        plume.rotation.z = -0.6;
    });
}

// The spider web in a pointed iron frame that stands at the back.
function webArch(put: Put, z: number): void {
    const rim: readonly Point[] = [
        [-0.12, 0.26, z],
        [-0.12, 0.48, z],
        [-0.07, 0.57, z],
        [0, 0.64, z],
        [0.07, 0.57, z],
        [0.12, 0.48, z],
        [0.12, 0.26, z],
    ];
    sheet(
        put,
        '#4a2a8a',
        rim.map(([x, y, at]) => [x, y, at - 0.008]),
    );
    const middle: Point = [0, 0.43, z];
    rim.forEach((point, i) => {
        const next = rim[i + 1];
        addTimber(put, '#c8b8ff', middle, point, 0.004);
        if (!next) return;
        addTimber(put, IRON, point, next, 0.018);
        for (const share of [0.4, 0.72]) {
            const toward = ([x, y]: Point): Point => [
                x * share,
                middle[1] + (y - middle[1]) * share,
                z,
            ];
            addTimber(put, '#c8b8ff', toward(point), toward(next), 0.004);
        }
    });
}

export function redIron(decor: Decor): void {
    const { put, bulb } = decor;
    base(put, 0.7, 0.34, 0.06, '#7a1414', IRON);
    put(new BoxGeometry(0.24, 0.09, 0.26), '#8a1a18', [0, 0.12, -0.06]);
    for (let i = 0; i < 4; i++)
        put(new BoxGeometry(0.13, 0.024, 0.035), IRON, [0, 0.085 + i * 0.024, 0.17 - i * 0.033]);
    for (const side of [-1, 1]) {
        railing(put, side * 0.162, -0.34, 0.34, 0.072);
        railing(put, side * 0.115, -0.19, 0.07, 0.165);
        for (const z of [0.34, 0.07]) {
            const x = side * (z > 0.2 ? 0.155 : 0.115);
            const y = z > 0.2 ? 0.072 : 0.165;
            put(new BoxGeometry(0.03, 0.17, 0.03), IRON, [x, y + 0.085, z]);
            skull(put, [x, y + 0.197, z], 0.024);
            bulb([x, y + 0.175, z + 0.04], '#ff3a2a', 1.6);
        }
        turret(decor, [side * 0.135, 0.07, -0.28], 0.42, '#8a1a18');
        addTimber(put, IRON, [side * 0.07, 0.29, 0.095], [side * 0.004, 0.29, 0.11], 0.012);
        bulb([side * 0.165, 0.1, -0.06], '#ff2a1a', 1.6);
    }
    for (let i = -3; i <= 3; i++)
        put(new BoxGeometry(0.008, 0.11, 0.008), IRON, [i * 0.028, 0.23, 0.105]);
    addTimber(put, IRON, [-0.11, 0.287, 0.105], [0.11, 0.287, 0.105], 0.012);
    countess(put, [0, 0.165, 0.02]);
    bulb([0, 0.34, 0.11], '#ffe8d0', 1.2);
    webArch(put, -0.22);
}

function cauldron({ put, bulb }: Decor, [x, y, z]: Point): void {
    const pot = '#241c34';
    put(new SphereGeometry(0.098, 12, 8).scale(1, 0.85, 1), pot, [x, y + 0.11, z]);
    put(new TorusGeometry(0.076, 0.013, 5, 14), '#3a3050', [x, y + 0.18, z], (rim) => {
        rim.rotation.x = Math.PI / 2;
    });
    put(new CylinderGeometry(0.07, 0.07, 0.01, 12), '#7aff5a', [x, y + 0.183, z]);
    put(new TorusGeometry(0.03, 0.007, 4, 10), '#9aa0ac', [x, y + 0.11, z + 0.1]);
    around(7, (angle, i) => {
        const long = 0.04 + (i % 3) * 0.022;
        const at: Point = [
            x + Math.sin(angle) * 0.089,
            y + 0.18 - long / 2,
            z + Math.cos(angle) * 0.089,
        ];
        put(new CylinderGeometry(0.014, 0.006, long, 5), '#e8481a', at);
    });
    around(6, (angle) => {
        const flame: Point = [x + Math.sin(angle) * 0.07, y + 0.022, z + Math.cos(angle) * 0.07];
        put(new ConeGeometry(0.018, 0.05, 4), '#ff9a1a', flame);
    });
    for (const side of [-1, 1]) bulb([x + side * 0.06, y + 0.03, z + 0.09], '#ff6a1a', 2.2);
    for (const [dx, up] of [
        [-0.02, 0.215],
        [0.025, 0.255],
        [-0.005, 0.305],
    ] as const) {
        put(new IcosahedronGeometry(0.022, 0), '#8ad8ff', [x + dx, y + up, z]);
        bulb([x + dx, y + up, z + 0.02], '#5ab0ff', 1.2);
    }
}

// A witch in green with a tall bent hat, who stirs the pot.
function potWitch(put: Put, [x, y, z]: Point): void {
    person(put, [x, y, z], { coat: '#2f6a4a', gown: '#2f6a4a', skin: '#c8d8a0', hair: '#d8d0e8' });
    put(new CylinderGeometry(0.046, 0.046, 0.007, 9), BLACK, [x, y + 0.217, z]);
    put(new ConeGeometry(0.027, 0.085, 7), BLACK, [x, y + 0.262, z]);
    addTimber(put, BARK, [x - 0.02, y + 0.14, z + 0.03], [x - 0.1, y + 0.13, z + 0.08], 0.008);
}

function thorns(put: Put, [x, y, z]: Point, tall: number): void {
    for (let i = 0; i < 4; i++) {
        const swing = i % 2 ? 0.022 : -0.022;
        addTimber(
            put,
            VINE,
            [x + swing, y + (i * tall) / 4, z],
            [x - swing, y + ((i + 1) * tall) / 4, z + swing / 2],
            0.011,
        );
    }
}

// The purple dragon that rears over the ruin, with its wings spread.
function dragon({ put, bulb }: Decor): void {
    const neck: readonly Point[] = [
        [0, 0.3, -0.37],
        [0, 0.47, -0.4],
        [0, 0.62, -0.36],
        [0, 0.7, -0.27],
        [0, 0.71, -0.19],
    ];
    neck.slice(1).forEach((to, i) => {
        const from = neck[i] ?? to;
        addTimber(put, PURPLE, from, to, 0.09 - i * 0.012);
        put(new ConeGeometry(0.018, 0.06, 4), '#c070ff', [0, to[1] + 0.035, to[2] - 0.03], (s) => {
            s.rotation.x = -0.6;
        });
    });
    put(new BoxGeometry(0.095, 0.075, 0.085), PURPLE, [0, 0.72, -0.17]);
    addTimber(put, PURPLE, [0, 0.735, -0.15], [0, 0.71, -0.055], 0.058, 0.032);
    addTimber(put, '#5a2a8a', [0, 0.69, -0.16], [0, 0.635, -0.075], 0.05, 0.018);
    for (const side of [-1, 1]) {
        put(new ConeGeometry(0.018, 0.13, 5), '#2a1a44', [side * 0.045, 0.8, -0.21], (horn) => {
            horn.rotation.set(-0.45, 0, -side * 0.4);
        });
        put(new IcosahedronGeometry(0.015, 0), '#b8ff3a', [side * 0.044, 0.74, -0.135]);
        bulb([side * 0.052, 0.742, -0.12], '#c8ff3a', 1.8);
        for (const z of [-0.12, -0.085])
            put(new ConeGeometry(0.006, 0.022, 3).rotateX(Math.PI), '#f0e8d0', [
                side * 0.022,
                0.708 - (z + 0.12) * 0.2,
                z,
            ]);
        sheet(put, '#4a2478', [
            [side * 0.03, 0.42, -0.4],
            [side * 0.1, 0.68, -0.44],
            [side * 0.185, 0.76, -0.42],
            [side * 0.16, 0.6, -0.4],
            [side * 0.185, 0.5, -0.39],
            [side * 0.12, 0.47, -0.39],
            [side * 0.13, 0.36, -0.38],
        ]);
        addTimber(put, PURPLE, [side * 0.03, 0.42, -0.395], [side * 0.1, 0.68, -0.435], 0.016);
        addTimber(put, PURPLE, [side * 0.1, 0.68, -0.435], [side * 0.182, 0.757, -0.418], 0.012);
    }
    bulb([0, 0.67, -0.07], '#d060ff', 1.8);
}

function ruin(decor: Decor): void {
    const { put, bulb } = decor;
    put(new BoxGeometry(0.29, 0.25, 0.08), STONE, [0, 0.195, -0.42]);
    for (const x of [-0.11, -0.045, 0.045, 0.11])
        put(new BoxGeometry(0.035, 0.035, 0.08), STONE, [x, 0.335, -0.42]);
    put(new BoxGeometry(0.1, 0.16, 0.012), '#4a2e1e', [0, 0.15, -0.375]);
    for (const side of [-1, 1]) {
        turret(decor, [side * 0.14, 0.07, -0.47], 0.47, STONE);
        // Claws grip the little tower at each front corner of the ruin.
        put(new CylinderGeometry(0.035, 0.038, 0.3, 7), STONE, [side * 0.135, 0.22, -0.3]);
        put(new CylinderGeometry(0.045, 0.04, 0.03, 7), '#7a7686', [side * 0.135, 0.38, -0.3]);
        addTimber(put, PURPLE, [side * 0.03, 0.42, -0.39], [side * 0.135, 0.405, -0.3], 0.028);
        for (const dx of [-0.02, 0, 0.02])
            addTimber(
                put,
                '#c070ff',
                [side * (0.135 + dx), 0.408, -0.29],
                [side * (0.135 + dx), 0.355, -0.248],
                0.01,
            );
        thorns(put, [side * 0.12, 0.07, -0.255], 0.28);
        bulb([side * 0.1, 0.1, -0.32], '#a050ff', 1.8);
    }
}

export function dragonCauldron(decor: Decor): void {
    const { put, bulb } = decor;
    base(put, 1.03, 0.35, 0.055, '#3a2a58', '#5a4a7a');
    ruin(decor);
    dragon(decor);
    cauldron(decor, [0, 0.07, 0.29]);
    potWitch(put, [0.07, 0.07, 0.11]);
    for (const side of [-1, 1]) {
        for (const [z, tall] of [
            [0.42, 0.34],
            [0.06, 0.44],
        ] as const) {
            const [x, top] = [side * 0.14, 0.07 + tall];
            put(new CylinderGeometry(0.012, 0.018, tall, 6), '#4a4060', [x, 0.07 + tall / 2, z]);
            put(new CylinderGeometry(0.024, 0.008, 0.022, 7), '#4a4060', [x, top, z]);
            put(new CylinderGeometry(0.014, 0.018, 0.05, 7), '#ffc86a', [x, top + 0.035, z]);
            bulb([x, top + 0.05, z], '#ffb040', 1.8);
            thorns(put, [x, 0.07, z + 0.018], tall * 0.8);
        }
        thorns(put, [side * 0.155, 0.07, -0.1], 0.16);
        addTimber(put, VINE, [side * 0.16, 0.16, -0.1], [side * 0.14, 0.34, 0.06], 0.008);
        bulb([side * 0.155, 0.09, 0.24], '#4aff6a', 1.4);
    }
}
