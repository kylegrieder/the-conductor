import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
    type Object3D,
} from 'three';

import { addBox } from './boxes';
import type { Put } from './pieces';
import { slopes } from './shapes';

const [IVORY, SHELL, BRASS, SHADE] = ['#f6f1e6', '#e4dccb', '#c99a3a', '#3f5f66'];
const [MINT, CORAL, SKY, PLUM] = ['#8fcab8', '#e59a82', '#a5c6e2', '#a88bb8'];
const DOORS = [CORAL, MINT, PLUM, SKY] as const;

// The railroad runs between this wall and the clock tower that stands in front of it.
const WALL = { back: -1.09, front: -0.87 } as const;

type Crown = 'steps' | 'cone' | 'fan' | 'spire' | 'comb' | 'drum';
type Panel = 'ribs' | 'lozenges' | 'arches' | 'hoop' | 'ladder';
interface Bay {
    readonly x: number;
    readonly wide: number;
    readonly tall: number;
    readonly crown: Crown;
    readonly panel: Panel;
    readonly tint: string;
}

const bay = (
    x: number,
    wide: number,
    tall: number,
    crown: Crown,
    panel: Panel,
    tint: string,
): Bay => ({ x, wide, tall, crown, panel, tint });

const BAYS: readonly Bay[] = [
    bay(-2.98, 0.46, 0.55, 'comb', 'arches', MINT),
    bay(-2.5, 0.5, 0.84, 'steps', 'ladder', SKY),
    bay(-1.99, 0.52, 1.08, 'cone', 'hoop', CORAL),
    bay(-1.46, 0.54, 1.32, 'fan', 'ribs', MINT),
    bay(-0.95, 0.48, 1.02, 'steps', 'lozenges', PLUM),
    bay(-0.49, 0.44, 1.46, 'spire', 'ladder', SKY),
    bay(0.02, 0.58, 1.2, 'comb', 'ribs', CORAL),
    bay(0.59, 0.56, 1.52, 'drum', 'hoop', MINT),
    bay(1.11, 0.48, 1.14, 'fan', 'arches', SKY),
    bay(1.63, 0.56, 1.7, 'spire', 'lozenges', CORAL),
    bay(2.16, 0.5, 1.28, 'steps', 'ribs', PLUM),
    bay(2.65, 0.48, 1, 'cone', 'hoop', MINT),
    bay(3.08, 0.38, 0.7, 'comb', 'arches', SKY),
];

const MIDDLE = (WALL.back + WALL.front) / 2;
const DEEP = WALL.front - WALL.back;

const CROWNS: Readonly<Record<Crown, (put: Put, bay: Bay) => void>> = {
    steps(put, { wide, tall, tint }) {
        [0.72, 0.46, 0.22].forEach((share, i) => {
            const size = [wide * share, 0.1, DEEP * (0.86 - i * 0.14)] as const;
            put(new BoxGeometry(...size), i % 2 ? tint : IVORY, [0, tall + 0.05 + i * 0.1, MIDDLE]);
        });
        put(new SphereGeometry(0.045, 8, 6), BRASS, [0, tall + 0.335, MIDDLE]);
    },
    cone(put, { tall, tint }) {
        put(new CylinderGeometry(0.17, 0.17, 0.12, 12), tint, [0, tall + 0.06, MIDDLE]);
        put(new ConeGeometry(0.2, 0.5, 12), IVORY, [0, tall + 0.37, MIDDLE]);
        put(new SphereGeometry(0.04, 8, 6), BRASS, [0, tall + 0.64, MIDDLE]);
    },
    fan(put, { tall, tint }) {
        [-2, -1, 0, 1, 2].forEach((i) => {
            const long = 0.46 - Math.abs(i) * 0.05;
            const lean = i * 0.36;
            const at = [Math.sin(lean) * long * 0.5, tall + Math.cos(lean) * long * 0.5] as const;
            const blade = new BoxGeometry(0.07, long, 0.05 + Math.abs(i) * 0.02);
            put(blade, i % 2 ? tint : IVORY, [...at, MIDDLE], (piece) => {
                piece.rotation.z = -lean;
            });
        });
        const hub = new CylinderGeometry(0.1, 0.1, 0.16, 12).rotateX(Math.PI / 2);
        put(hub, BRASS, [0, tall + 0.02, MIDDLE]);
    },
    spire(put, { wide, tall, tint }) {
        put(new BoxGeometry(wide * 0.6, 0.12, DEEP * 0.8), tint, [0, tall + 0.06, MIDDLE]);
        put(slopes(wide * 0.5, 0.62, DEEP * 0.7, 0.06), IVORY, [0, tall + 0.43, MIDDLE]);
        put(new CylinderGeometry(0.012, 0.012, 0.16, 5), BRASS, [0, tall + 0.8, MIDDLE]);
        put(new TorusGeometry(0.055, 0.012, 5, 12), BRASS, [0, tall + 0.85, MIDDLE]);
    },
    comb(put, { wide, tall, tint }) {
        [0.14, 0.24, 0.32, 0.24, 0.14].forEach((high, i) => {
            const x = ((i + 0.5) / 5 - 0.5) * wide;
            const fin = new BoxGeometry(wide / 5 - 0.03, high, DEEP * 0.7);
            put(fin, i % 2 ? tint : IVORY, [x, tall + high / 2, MIDDLE]);
        });
    },
    drum(put, { tall, tint }) {
        put(new CylinderGeometry(0.2, 0.2, 0.22, 12), SHELL, [0, tall + 0.11, MIDDLE]);
        put(new CylinderGeometry(0.215, 0.215, 0.04, 12), BRASS, [0, tall + 0.23, MIDDLE]);
        const dome = new SphereGeometry(0.19, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
        put(dome, tint, [0, tall + 0.24, MIDDLE]);
        put(new ConeGeometry(0.03, 0.3, 6), BRASS, [0, tall + 0.55, MIDDLE]);
    },
};

const FACE = WALL.front;
// Each panel stands a little out of its wall, so that no two planes are shared.
const PANELS: Readonly<Record<Panel, (put: Put, bay: Bay) => void>> = {
    ribs(put, { wide, tall, tint }) {
        for (const share of [-0.3, -0.1, 0.1, 0.3]) {
            const rib = new BoxGeometry(wide * 0.09, tall * 0.62, 0.03);
            put(rib, tint, [wide * share, tall * 0.56, FACE + 0.008]);
        }
        addBox(
            put,
            BRASS,
            [-wide * 0.4, wide * 0.4],
            [tall * 0.2, tall * 0.23],
            [FACE, FACE + 0.03],
        );
    },
    lozenges(put, { wide, tall, tint }) {
        const size = wide * 0.24;
        for (let row = 0; row < 4; row++) {
            for (const side of row % 2 ? [0] : [-1, 1]) {
                const tile = new BoxGeometry(size, size, 0.03).rotateZ(Math.PI / 4);
                const at = [side * wide * 0.22, tall * (0.3 + row * 0.17), FACE + 0.006] as const;
                put(tile, row % 2 ? BRASS : tint, at);
            }
        }
    },
    arches(put, { wide, tall, tint }) {
        for (const side of [-1, 1]) {
            const [x, high] = [side * wide * 0.23, tall * 0.42];
            const half = wide * 0.15;
            addBox(put, SHADE, [x - half, x + half], [0.12, 0.12 + high], [FACE, FACE + 0.014]);
            const top = new CylinderGeometry(half, half, 0.03, 12).rotateX(Math.PI / 2);
            put(top, SHADE, [x, 0.12 + high, FACE]);
        }
        addBox(
            put,
            tint,
            [-wide * 0.42, wide * 0.42],
            [tall * 0.82, tall * 0.88],
            [FACE, FACE + 0.02],
        );
    },
    hoop(put, { wide, tall, tint }) {
        const [y, size] = [tall * 0.7, wide * 0.32];
        const disc = new CylinderGeometry(size, size, 0.02, 18).rotateX(Math.PI / 2);
        put(disc, tint, [0, y, FACE + 0.004]);
        put(new TorusGeometry(size, 0.018, 5, 18), BRASS, [0, y, FACE + 0.012]);
        for (const lean of [0, Math.PI / 3, -Math.PI / 3]) {
            put(new BoxGeometry(0.018, size * 2, 0.02), IVORY, [0, y, FACE + 0.012], (spoke) => {
                spoke.rotation.z = lean;
                spoke.position.z += lean * 0.002;
            });
        }
        addBox(put, SHELL, [-wide * 0.3, wide * 0.3], [0.1, tall * 0.34], [FACE, FACE + 0.016]);
    },
    ladder(put, { wide, tall, tint }) {
        const rungs = Math.round(tall / 0.17);
        for (let i = 1; i < rungs; i++) {
            const y = (tall * i) / rungs;
            const half = wide * (i % 2 ? 0.34 : 0.22);
            addBox(
                put,
                i % 3 ? tint : BRASS,
                [-half, half],
                [y - 0.028, y + 0.028],
                [FACE, FACE + 0.025],
            );
        }
    },
};

function addTower(put: Put): void {
    const [back, front] = [-0.29, 0.5];
    addBox(put, IVORY, [-0.72, 0.72], [0, 0.36], [back, front]);
    addBox(put, BRASS, [-0.75, 0.75], [0.36, 0.39], [back - 0.005, front + 0.03]);
    // The canal runs in under the plinth on both sides, behind dark arches
    for (const x of [-0.54, -0.27, 0, 0.27, 0.54]) {
        addBox(put, SHADE, [x - 0.08, x + 0.08], [0.02, 0.2], [front - 0.02, front + 0.012]);
        const top = new CylinderGeometry(0.08, 0.08, 0.03, 12).rotateX(Math.PI / 2);
        put(top, SHADE, [x, 0.2, front - 0.001]);
    }
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.03, 0.2, 0.3), SHADE, [side * 0.708, 0.11, 0.12]);
    }
    addBox(put, SHELL, [-0.54, 0.54], [0.38, 0.7], [back + 0.03, 0.3]);
    DOORS.concat(DOORS.slice(0, 2)).forEach((colour, i) => {
        const x = (i - 2.5) * 0.17;
        addBox(put, BRASS, [x - 0.066, x + 0.066], [0.39, 0.64], [0.29, 0.312]);
        for (const [from, to] of [
            [-0.052, -0.004],
            [0.004, 0.052],
        ] as const) {
            addBox(put, colour, [x + from, x + to], [0.4, 0.62], [0.3, 0.325]);
        }
    });
    addBox(put, IVORY, [-0.57, 0.57], [0.7, 0.75], [back + 0.01, 0.34]);
    addBox(put, IVORY, [-0.37, 0.37], [0.74, 1.62], [back + 0.06, 0.18]);
    for (const side of [-1, 1]) {
        [0.62, 0.44, 0.26].forEach((high, i) => {
            const x = side * (0.42 + i * 0.055);
            put(new BoxGeometry(0.03, high, 0.24), i % 2 ? MINT : IVORY, [x, 0.74 + high / 2, 0]);
        });
    }
    addDial(put, 1.2, 0.18);
    addTowerCrown(put);
}

// A plain dial with twelve marks and two hands.
function addDial(put: Put, y: number, face: number): void {
    const plate = (radius: number, thick: number) =>
        new CylinderGeometry(radius, radius, thick, 28).rotateX(Math.PI / 2);
    put(plate(0.33, 0.04), BRASS, [0, y, face + 0.005]);
    put(plate(0.29, 0.05), '#fbf9f2', [0, y, face + 0.01]);
    const mark = (angle: number, long: number, wide: number, out: number, lift: number) => {
        const at = [Math.sin(angle) * out, y + Math.cos(angle) * out, face + lift] as const;
        put(new BoxGeometry(wide, long, 0.012), SHADE, at, (piece: Object3D) => {
            piece.rotation.z = -angle;
        });
    };
    for (let hour = 0; hour < 12; hour++) mark((hour * Math.PI) / 6, 0.045, 0.018, 0.245, 0.034);
    mark(-0.92, 0.14, 0.026, 0.06, 0.04);
    mark(1.05, 0.21, 0.018, 0.09, 0.047);
    put(plate(0.024, 0.03), BRASS, [0, y, face + 0.045]);
}

function addTowerCrown(put: Put): void {
    const z = -0.025;
    [0.8, 0.6, 0.42].forEach((wide, i) => {
        const size = [wide, 0.09, 0.44 - i * 0.06] as const;
        put(new BoxGeometry(...size), i % 2 ? SKY : IVORY, [0, 1.655 + i * 0.09, z]);
    });
    for (const side of [-1, 1]) {
        put(new ConeGeometry(0.06, 0.34, 8), IVORY, [side * 0.35, 1.86, z]);
        put(new SphereGeometry(0.026, 6, 5), BRASS, [side * 0.35, 2.04, z]);
        put(new BoxGeometry(0.04, 0.24, 0.22), IVORY, [side * 0.13, 1.99, z]);
    }
    // An open lantern, with a round lamp inside it
    put(new SphereGeometry(0.07, 8, 6), BRASS, [0, 1.94, z]);
    put(new BoxGeometry(0.38, 0.04, 0.32), CORAL, [0, 2.12, z]);
    put(slopes(0.3, 0.3, 0.26, 0.06), IVORY, [0, 2.29, z]);
    put(new SphereGeometry(0.035, 8, 6), BRASS, [0, 2.45, z]);
}

// The long white front of the canal boat ride, and the clock tower that stands before it.
export function smallworld(put: Put): void {
    BAYS.forEach((plan, i) => {
        const at: Put = (geometry, colour, [x, y, z], ...rest) =>
            put(geometry, colour, [x + plan.x, y, z + (i % 2) * 0.03], ...rest);
        const half = plan.wide / 2;
        addBox(at, IVORY, [-half, half], [0, plan.tall], [WALL.back, WALL.front]);
        PANELS[plan.panel](at, plan);
        CROWNS[plan.crown](at, plan);
    });
    addTower(put);
}
