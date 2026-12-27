import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import type { Put } from './pieces';

type Point = readonly [x: number, y: number, z: number];
const [SKIN, WHITE, BLACK, GOLD] = ['#e0ac86', '#f4f2ee', '#1a1a1c', '#d4a73c'];
const [RED, GREEN, FUR] = ['#c0272d', '#1f6b3a', '#a8642c'];

export interface Look {
    readonly coat: string;
    readonly legs?: string;
    // A skirt or a robe that reaches the ground, instead of legs.
    readonly gown?: string;
    readonly hair?: string;
    readonly skin?: string;
    readonly hat?: { readonly colour: string; readonly tall?: number; readonly pointed?: true };
    // Round ears on top of the head.
    readonly ears?: string;
    readonly size?: number;
}

// Somebody about a metre and three quarters tall, who faces the way the parade goes.
export function person(put: Put, [x, y, z]: Point, look: Look): void {
    const { coat, legs = BLACK, gown, hair, skin = SKIN, hat, ears, size = 1 } = look;
    const s = size;
    if (gown) {
        const skirt = new ConeGeometry(0.052 * s, 0.13 * s, 7, 1, true);
        put(skirt, gown, [x, y + 0.065 * s, z]);
    } else {
        for (const side of [-1, 1]) {
            const leg = new BoxGeometry(0.018 * s, 0.085 * s, 0.022 * s);
            put(leg, legs, [x + side * 0.014 * s, y + 0.042 * s, z]);
        }
    }
    const body = new CylinderGeometry(0.025 * s, 0.03 * s, 0.085 * s, 6);
    put(body, coat, [x, y + 0.125 * s, z]);
    for (const side of [-1, 1]) {
        const arm = new CylinderGeometry(0.009 * s, 0.009 * s, 0.075 * s, 4);
        put(arm, coat, [x + side * 0.036 * s, y + 0.135 * s, z + 0.012 * s], (piece) => {
            piece.rotation.set(-0.5, 0, side * 0.45);
        });
    }
    const top = y + 0.195 * s;
    put(new IcosahedronGeometry(0.026 * s, 1), skin, [x, top, z]);
    if (hair) put(new IcosahedronGeometry(0.029 * s, 1), hair, [x, top + 0.005 * s, z - 0.01 * s]);
    if (ears)
        for (const side of [-1, 1]) {
            const ear = new CylinderGeometry(0.017 * s, 0.017 * s, 0.008 * s, 8);
            put(ear, ears, [x + side * 0.024 * s, top + 0.03 * s, z], (piece) => {
                piece.rotation.x = Math.PI / 2;
            });
        }
    if (!hat) return;
    const tall = (hat.tall ?? 0.03) * s;
    const crown = hat.pointed
        ? new ConeGeometry(0.026 * s, tall, 7)
        : new CylinderGeometry(0.023 * s, 0.023 * s, tall, 7);
    put(crown, hat.colour, [x, top + 0.014 * s + tall / 2, z]);
}

const at0: Point = [0, 0, 0];
const plain = (look: Look) => (put: Put) => person(put, at0, look);

function soldier(put: Put): void {
    person(put, at0, { coat: '#b4232a', legs: WHITE, hat: { colour: BLACK, tall: 0.055 } });
    put(new ConeGeometry(0.011, 0.04, 5), WHITE, [0, 0.285, 0.012]);
    put(new CylinderGeometry(0.006, 0.02, 0.08, 6), GOLD, [0, 0.17, 0.06], (horn) => {
        horn.rotation.x = -Math.PI / 2;
    });
}

function snowman(put: Put): void {
    put(new SphereGeometry(0.058, 8, 6), WHITE, [0, 0.055, 0]);
    put(new SphereGeometry(0.044, 8, 6), WHITE, [0, 0.13, 0]);
    put(new SphereGeometry(0.032, 8, 6), WHITE, [0, 0.19, 0]);
    put(new TorusGeometry(0.03, 0.009, 4, 9), RED, [0, 0.163, 0], (scarf) => {
        scarf.rotation.x = Math.PI / 2;
    });
    put(new ConeGeometry(0.006, 0.03, 5), '#ee7d20', [0, 0.19, 0.042], (nose) => {
        nose.rotation.x = Math.PI / 2;
    });
    put(new CylinderGeometry(0.02, 0.02, 0.04, 8), BLACK, [0, 0.235, 0]);
    put(new CylinderGeometry(0.034, 0.034, 0.006, 8), BLACK, [0, 0.216, 0]);
}

// Skaters dressed as snowflakes, with a spray of points behind their shoulders.
function skater(put: Put): void {
    person(put, at0, { coat: WHITE, legs: WHITE, hair: WHITE });
    for (let i = -3; i <= 3; i++) {
        const angle = i * 0.48;
        const at: Point = [Math.sin(angle) * 0.06, 0.16 + Math.cos(angle) * 0.06, -0.03];
        put(new ConeGeometry(0.008, 0.1, 3), '#d5dde5', at, (point) => {
            point.rotation.z = -angle;
        });
    }
}

function gingerbread(put: Put): void {
    const [cookie, icing] = ['#b5722e', WHITE];
    for (const side of [-1, 1]) {
        const leg = new CylinderGeometry(0.018, 0.02, 0.09, 6);
        put(leg, cookie, [side * 0.026, 0.045, 0]);
        put(
            new CylinderGeometry(0.014, 0.014, 0.075, 6),
            cookie,
            [side * 0.058, 0.15, 0],
            (arm) => {
                arm.rotation.z = side * 1.1;
            },
        );
    }
    put(new CylinderGeometry(0.042, 0.046, 0.1, 8), cookie, [0, 0.13, 0]);
    put(new SphereGeometry(0.044, 8, 6), cookie, [0, 0.215, 0]);
    for (const y of [0.11, 0.14, 0.17])
        put(new IcosahedronGeometry(0.008, 0), icing, [0, y, 0.046]);
    put(new BoxGeometry(0.034, 0.007, 0.008), icing, [0, 0.202, 0.043]);
}

function reindeer(put: Put): void {
    person(put, at0, { coat: FUR, legs: FUR, skin: FUR });
    put(new BoxGeometry(0.03, 0.05, 0.012), '#e8d2a8', [0, 0.125, 0.026]);
    put(new SphereGeometry(0.017, 6, 5), '#e8d2a8', [0, 0.188, 0.026]);
    put(new TorusGeometry(0.024, 0.007, 4, 8), RED, [0, 0.168, 0], (collar) => {
        collar.rotation.x = Math.PI / 2;
    });
    for (const side of [-1, 1]) {
        for (const [out, up, lean] of [
            [0.026, 0.238, 0.45],
            [0.038, 0.25, 1.1],
        ] as const)
            put(
                new CylinderGeometry(0.003, 0.004, 0.05, 4),
                '#6b4a2a',
                [side * out, up, 0],
                (a) => {
                    a.rotation.z = -side * lean;
                },
            );
    }
}

// A dancer's wide skirt, with bands of ribbon round its hem.
function folklorico(put: Put): void {
    person(put, at0, { coat: RED, gown: RED, hair: BLACK });
    put(new ConeGeometry(0.088, 0.1, 10, 1, true), RED, [0, 0.055, 0]);
    ['#f1c232', '#2f9e60', '#2f6fc4'].forEach((ribbon, i) => {
        const radius = 0.084 - i * 0.013;
        put(new TorusGeometry(radius, 0.004, 3, 12), ribbon, [0, 0.014 + i * 0.016, 0], (band) => {
            band.rotation.x = Math.PI / 2;
        });
    });
}

// A giant puppet worn on the shoulders, more than twice as tall as the dancers round it.
function mojiganga(put: Put): void {
    put(new CylinderGeometry(0.055, 0.1, 0.3, 9), '#c43b7c', [0, 0.16, 0]);
    put(new TorusGeometry(0.09, 0.008, 4, 12), '#f1c232', [0, 0.07, 0], (band) => {
        band.rotation.x = Math.PI / 2;
    });
    put(new SphereGeometry(0.07, 9, 7), '#d99a6c', [0, 0.38, 0]);
    put(new SphereGeometry(0.074, 9, 7), BLACK, [0, 0.396, -0.016]);
    for (let i = 0; i < 5; i++) {
        const angle = (i - 2) * 0.55;
        const flower = ['#f1c232', '#e0452c', '#f4f2ee'][i % 3] ?? WHITE;
        put(new IcosahedronGeometry(0.02, 0), flower, [
            Math.sin(angle) * 0.068,
            0.41 + Math.cos(angle) * 0.045,
            0.02,
        ]);
    }
}

function mariachi(put: Put): void {
    person(put, at0, { coat: BLACK });
    put(new BoxGeometry(0.012, 0.05, 0.01), WHITE, [0, 0.13, 0.03]);
    put(new CylinderGeometry(0.062, 0.05, 0.01, 10), '#2a2320', [0, 0.215, 0]);
    put(new ConeGeometry(0.024, 0.045, 7), '#2a2320', [0, 0.24, 0]);
    put(new BoxGeometry(0.075, 0.03, 0.016), '#a5652c', [0.01, 0.125, 0.045], (guitar) => {
        guitar.rotation.z = 0.35;
    });
}

function drummer(put: Put): void {
    person(put, at0, { coat: '#f1c232', legs: WHITE, hat: { colour: GREEN, tall: 0.02 } });
    put(new CylinderGeometry(0.036, 0.036, 0.05, 9), '#2f6fc4', [0, 0.1, 0.062]);
    put(new CylinderGeometry(0.033, 0.033, 0.054, 9), WHITE, [0, 0.1, 0.062]);
}

// Everyone who walks in a parade, by the costume that they wear.
export const WALKERS = {
    soldier,
    snowman,
    skater,
    gingerbread,
    reindeer,
    folklorico,
    mojiganga,
    mariachi,
    drummer,
    elf: plain({ coat: GREEN, legs: RED, hat: { colour: RED, tall: 0.05, pointed: true } }),
    baker: plain({ coat: '#f5f5f0', legs: '#2b7d78', hat: { colour: WHITE, tall: 0.045 } }),
    courtier: plain({ coat: '#c9a646', gown: '#e8dfc0', hair: '#6b4a2a' }),
    victorian: plain({
        coat: '#1f4d33',
        gown: '#c9a646',
        hat: { colour: BLACK, tall: 0.03 },
    }),
} as const satisfies Readonly<Record<string, (put: Put) => void>>;
export type Costume = keyof typeof WALKERS;
