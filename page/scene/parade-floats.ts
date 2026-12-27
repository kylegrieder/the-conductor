import {
    BoxGeometry,
    ConeGeometry,
    CylinderGeometry,
    IcosahedronGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import { GOLD, RED, type Decor } from './decor/kit';
import { person } from './parade-figures';
import { around, type Put } from './pieces';
import type { Point } from './timber';

const [SNOW, ICE, MARBLE, WOOD] = ['#f2f7fa', '#bfe0ee', '#ebc9c0', '#d9b46a'];
const [BROWN, WHITE, PINK] = ['#6b3a24', '#f7f3ec', '#e86a8a'];
const MOUSE = { coat: RED, ears: '#1a1a1c', hair: '#1a1a1c' } as const;

// A low stage on hidden wheels, which every float is built on.
function base(put: Put, long: number, wide: number, high: number, colour: string, trim = GOLD) {
    put(new BoxGeometry(wide, high, long), colour, [0, high / 2 + 0.012, 0]);
    put(new BoxGeometry(wide + 0.012, 0.014, long + 0.012), trim, [0, high + 0.012, 0]);
}

function drift(put: Put, [x, y, z]: Point, size: number, colour = SNOW): void {
    put(new IcosahedronGeometry(size, 1).scale(1, 0.55, 1), colour, [x, y, z]);
}

function candyCane(put: Put, [x, y, z]: Point, tall: number): void {
    for (let i = 0; i < 5; i++) {
        const part = new CylinderGeometry(0.009, 0.009, tall / 5, 5);
        put(part, i % 2 ? RED : WHITE, [x, y + ((i + 0.5) * tall) / 5, z]);
    }
    put(new TorusGeometry(0.02, 0.009, 4, 7, Math.PI), RED, [x + 0.02, y + tall, z]);
}

function blockTower(put: Put, colours: readonly string[]): void {
    for (let i = 0; i < 7; i++) {
        const [size, row] = [0.115, Math.floor(i / 3)];
        const at: Point = [
            ((i % 3) - 1) * 0.1 * (row === 2 ? 0 : 1),
            0.15 + row * size,
            (i % 2) * 0.05 - 0.02,
        ];
        put(new BoxGeometry(size, size, size), WOOD, at, (block) => {
            block.rotation.y = i * 0.7;
        });
        put(
            new BoxGeometry(size * 1.02, size * 0.55, size * 0.55),
            colours[i % 3] ?? RED,
            at,
            (b) => {
                b.rotation.y = i * 0.7;
            },
        );
    }
}

// Three great books under a music box, with a teddy bear in front and a dancer on top.
function opening({ put, wreath, gift }: Decor): void {
    base(put, 0.62, 0.36, 0.07, '#2f5a33');
    [
        ['#2e6b3f', 0.3, 0.4],
        ['#7a2e2e', 0.27, 0.36],
        ['#2f4f8f', 0.23, 0.32],
    ].forEach(([colour, wide, long], i) => {
        const y = 0.12 + i * 0.07;
        put(new BoxGeometry(Number(wide), 0.062, Number(long)), String(colour), [0, y, -0.06]);
        put(new BoxGeometry(Number(wide) + 0.004, 0.036, Number(long) - 0.02), '#d9c08a', [
            0.006,
            y,
            -0.06,
        ]);
    });
    put(new BoxGeometry(0.15, 0.1, 0.13), '#8a4e2a', [0, 0.35, -0.06]);
    person(put, [0, 0.4, -0.06], { coat: '#dde8f5', gown: '#dde8f5', hair: '#8a5a2a', size: 0.8 });
    put(new SphereGeometry(0.065, 9, 7), '#9c7a55', [0, 0.14, 0.23]);
    put(new SphereGeometry(0.048, 9, 7), '#9c7a55', [0, 0.235, 0.235]);
    for (const side of [-1, 1])
        put(new SphereGeometry(0.018, 6, 5), '#9c7a55', [side * 0.036, 0.275, 0.23]);
    put(new BoxGeometry(0.06, 0.026, 0.02), RED, [0, 0.196, 0.28]);
    wreath([0, 0.34, -0.26], 0.13, 0);
    gift([-0.12, 0.08, 0.2], 0.07, RED, GOLD);
    gift([0.12, 0.08, 0.2], 0.06, '#1f7f8f', GOLD);
}

// The mailroom at the North Pole: a snowy cabin on grey stones, beside a tall tree.
function mailroom({ put, tree, gift, bulb }: Decor): void {
    base(put, 0.72, 0.36, 0.08, '#8c877d', SNOW);
    put(new BoxGeometry(0.26, 0.17, 0.26), '#9a6a34', [0.02, 0.18, -0.16]);
    for (const side of [-1, 1])
        put(
            new BoxGeometry(0.19, 0.025, 0.32),
            SNOW,
            [0.02 + side * 0.075, 0.305, -0.16],
            (roof) => {
                roof.rotation.z = -side * 0.62;
            },
        );
    put(new BoxGeometry(0.07, 0.07, 0.01), '#ffd27a', [0.02, 0.19, -0.026]);
    bulb([0.02, 0.19, 0], '#ffc877', 2);
    tree([-0.1, 0.09, 0.09], { tall: 0.42, wide: 0.09, bulbs: ['#ffd27a', '#ff5a4a'] });
    person(put, [0.09, 0.09, 0.24], { ...MOUSE, gown: RED });
    person(put, [-0.03, 0.09, 0.27], { ...MOUSE, legs: '#1f6b3a' });
    person(put, [0.02, 0.35, -0.16], {
        coat: '#2f6fc4',
        legs: '#ee9b20',
        skin: '#ffffff',
        hat: { colour: '#2f6fc4', tall: 0.015 },
        size: 0.8,
    });
    [RED, '#1f7f8f', GOLD].forEach((colour, i) =>
        gift([0.14, 0.09, 0.12 - i * 0.05], 0.05, colour, WHITE),
    );
}

// Curling waves of ice that climb to a great snowflake.
function frozen({ put, bulb }: Decor): void {
    base(put, 0.98, 0.34, 0.05, '#2f6fc4', ICE);
    for (let i = 0; i < 9; i++) {
        const [z, side] = [0.42 - i * 0.1, i % 2 ? 1 : -1];
        const high = 0.1 + i * 0.024;
        const wave = new CylinderGeometry(0.07, 0.12, high, 7);
        put(wave, i % 3 ? '#4f93d8' : '#9cd0ee', [side * 0.06, 0.05 + high / 2, z]);
        drift(put, [side * 0.06, 0.055 + high, z], 0.075, '#e8f6fc');
    }
    around(6, (angle) => {
        put(new BoxGeometry(0.018, 0.34, 0.012), '#f4faff', [0, 0.44, -0.42], (arm) => {
            arm.rotation.z = angle / 2;
        });
        const tip: Point = [Math.sin(angle) * 0.16, 0.44 + Math.cos(angle) * 0.16, -0.41];
        put(new IcosahedronGeometry(0.022, 0), '#f4faff', tip);
        bulb(tip, '#bfe0ff', 1.4);
    });
    person(put, [0, 0.31, -0.28], { coat: '#bfe6f2', gown: '#8fd0ee', hair: '#efe0a8' });
    person(put, [0.05, 0.14, 0.33], { coat: '#7a1f4b', gown: '#27327a', hair: '#a8502a' });
    drift(put, [-0.08, 0.19, 0.36], 0.035);
    drift(put, [-0.08, 0.235, 0.36], 0.026);
}

function gingerbreadBook({ put }: Decor): void {
    base(put, 0.34, 0.32, 0.06, BROWN);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.15, 0.28, 0.02), '#8a2f3a', [side * 0.072, 0.22, -0.02], (page) => {
            page.rotation.y = side * 0.25;
        });
        put(new BoxGeometry(0.135, 0.26, 0.02), '#e6c77a', [side * 0.072, 0.22, 0], (page) => {
            page.rotation.y = side * 0.25;
        });
    }
    put(new CylinderGeometry(0.006, 0.006, 0.18, 5), WHITE, [0.05, 0.42, -0.02]);
    put(new CylinderGeometry(0.055, 0.055, 0.018, 12), '#7b4fa8', [0.05, 0.52, -0.02], (sweet) => {
        sweet.rotation.x = Math.PI / 2;
    });
    put(new TorusGeometry(0.032, 0.008, 4, 10), WHITE, [0.05, 0.52, -0.008]);
}

function gingerbreadHouse({ put, bulb }: Decor): void {
    base(put, 0.72, 0.36, 0.06, WHITE, RED);
    put(new BoxGeometry(0.28, 0.2, 0.34), BROWN, [0, 0.17, -0.12]);
    put(
        new CylinderGeometry(0.001, 0.2, 0.17, 4, 1).rotateY(Math.PI / 4),
        BROWN,
        [0, 0.35, -0.12],
        (r) => {
            r.scale.z = 1.25;
        },
    );
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.03, 0.22, 0.4), WHITE, [side * 0.105, 0.35, -0.12], (icing) => {
            icing.rotation.z = side * 0.72;
        });
        candyCane(put, [side * 0.155, 0.07, 0.09], 0.2);
        put(new IcosahedronGeometry(0.022, 0), PINK, [side * 0.09, 0.2, 0.055]);
        bulb([side * 0.09, 0.2, 0.08], '#ffb0c4', 1.2);
    }
    put(new BoxGeometry(0.07, 0.12, 0.012), WHITE, [0, 0.13, 0.052]);
    put(new CylinderGeometry(0.045, 0.035, 0.06, 9), RED, [0.09, 0.1, 0.23]);
    person(put, [-0.04, 0.07, 0.24], {
        coat: '#ee7d20',
        legs: '#2f6fc4',
        skin: '#1f1c1c',
        hat: { colour: '#5a8a3a', tall: 0.05 },
        size: 1.12,
    });
}

const COUPLES = [
    ['#6fae5a', '#e8dfa0'],
    ['#e07aa8', '#7a3f6a'],
    ['#a9cbea', '#f4f2ee'],
    ['#5fc0a8', '#f4f2ee'],
] as const;
// An open dome on marble columns, where four couples dance.
function ballroom({ put, swag, bulb }: Decor): void {
    base(put, 0.88, 0.37, 0.05, MARBLE);
    put(new CylinderGeometry(0.17, 0.18, 0.06, 18).scale(1, 1, 2.2), MARBLE, [0, 0.09, 0]);
    for (const [x, z] of [
        [-0.12, -0.16],
        [0.12, -0.16],
        [-0.12, 0.1],
        [0.12, 0.1],
    ] as const) {
        put(new CylinderGeometry(0.014, 0.018, 0.33, 8), MARBLE, [x, 0.28, z]);
        put(new BoxGeometry(0.045, 0.02, 0.045), GOLD, [x, 0.45, z]);
        bulb([x, 0.47, z], '#ffd890', 1.2);
    }
    for (const turn of [-1, 1]) {
        const rib = new TorusGeometry(0.175, 0.008, 4, 14, Math.PI);
        put(rib, GOLD, [0, 0.46, -0.03], (arch) => {
            arch.rotation.y = turn * 0.8;
            arch.scale.y = 0.75;
        });
    }
    put(new ConeGeometry(0.03, 0.03, 6).rotateX(Math.PI), GOLD, [0, 0.605, -0.03]);
    for (const side of [-1, 1])
        swag([side * 0.17, 0.12, 0.38], [side * 0.17, 0.12, -0.38], 0.04, {
            thick: 0.02,
            bows: false,
        });
    COUPLES.forEach(([gown, coat], i) => {
        const z = 0.3 - i * 0.2;
        person(put, [-0.035, 0.12, z], { coat: gown, gown, hair: i % 2 ? '#e8c860' : '#5a3a22' });
        person(put, [0.035, 0.12, z], { coat, legs: '#efe7d4', hair: '#4a3222' });
    });
}

// A tower of alphabet blocks under a toy spaceship.
function spaceBlocks({ put, bulb }: Decor): void {
    base(put, 0.5, 0.36, 0.06, '#2f55a4', '#7ed957');
    blockTower(put, ['#b03a2e', '#2e7d4f', '#2f55a4']);
    put(new CylinderGeometry(0.11, 0.07, 0.035, 10), '#c8ccd6', [0, 0.44, 0]);
    bulb([0.1, 0.44, 0], '#7dff9a', 1.4);
    bulb([-0.1, 0.44, 0], '#ff6a6a', 1.4);
    person(put, [0, 0.39, 0], { coat: WHITE, legs: WHITE, hat: { colour: '#7b4fa8', tall: 0.02 } });
    for (const x of [-0.13, 0.13])
        person(put, [x, 0.07, 0.19], { coat: '#2f55a4', skin: '#7ed957', size: 0.62 });
}

function jeep({ put, swag }: Decor): void {
    put(new BoxGeometry(0.24, 0.09, 0.44), '#c4232b', [0, 0.1, 0]);
    put(new BoxGeometry(0.22, 0.05, 0.14), '#c4232b', [0, 0.16, 0.13]);
    put(new BoxGeometry(0.2, 0.07, 0.01), ICE, [0, 0.21, 0.055]);
    for (const side of [-1, 1]) {
        for (const z of [-0.14, 0.14])
            put(
                new CylinderGeometry(0.052, 0.052, 0.04, 10),
                '#23232a',
                [side * 0.12, 0.052, z],
                (w) => {
                    w.rotation.z = Math.PI / 2;
                },
            );
        put(
            new CylinderGeometry(0.018, 0.018, 0.01, 8),
            '#fff0c0',
            [side * 0.07, 0.15, 0.205],
            (l) => {
                l.rotation.x = Math.PI / 2;
            },
        );
    }
    const green = '#3e8e3a';
    const army = { coat: green, legs: green, skin: green, hat: { colour: green, tall: 0.02 } };
    person(put, [-0.05, 0.1, 0], army);
    person(put, [0.03, 0.14, -0.14], {
        coat: WHITE,
        legs: '#2f55a4',
        hair: RED,
        hat: { colour: RED },
    });
    swag([-0.12, 0.16, -0.22], [0.12, 0.16, -0.22], 0.04, { thick: 0.024 });
}

function cowboyBlocks({ put }: Decor): void {
    base(put, 0.5, 0.36, 0.06, '#8b5a2b');
    blockTower(put, ['#e8c531', '#b03a2e', '#2f55a4']);
    put(new CylinderGeometry(0.04, 0.045, 0.15, 7), '#8b5a2b', [0, 0.45, 0], (body) => {
        body.rotation.x = Math.PI / 2;
    });
    put(new BoxGeometry(0.03, 0.09, 0.035), '#8b5a2b', [0, 0.5, 0.075], (neck) => {
        neck.rotation.x = 0.4;
    });
    put(new BoxGeometry(0.028, 0.03, 0.065), '#8b5a2b', [0, 0.54, 0.11]);
    person(put, [0, 0.4, -0.01], {
        coat: '#e8c531',
        legs: '#2f55a4',
        hat: { colour: '#6b4a2a', tall: 0.02 },
        size: 0.9,
    });
}

function ornamentTree({ put, tree }: Decor): void {
    base(put, 0.4, 0.36, 0.07, RED);
    around(8, (angle) => {
        const at: Point = [Math.sin(angle) * 0.15, 0.1, Math.cos(angle) * 0.15];
        put(new IcosahedronGeometry(0.036, 0), angle % 1 > 0.5 ? RED : GOLD, at);
    });
    tree([0, 0.08, 0], { tall: 0.44, wide: 0.15, balls: [RED, GOLD, '#2e7d4f'] });
}

// The sleigh rides high between two snowy trees, with a sack of toys behind it.
function santa({ put, tree, gift, swag }: Decor): void {
    base(put, 1, 0.37, 0.06, SNOW, ICE);
    for (let i = 0; i < 8; i++)
        drift(put, [(i % 2 ? 1 : -1) * 0.08, 0.07, 0.4 - i * 0.11], 0.085 + (i % 3) * 0.01);
    for (const side of [-1, 1]) {
        tree([side * 0.115, 0.08, 0.16 - side * 0.05], {
            tall: 0.4,
            wide: 0.075,
            colour: '#24492e',
            balls: [SNOW, RED],
        });
        const runner = new TorusGeometry(0.2, 0.009, 4, 10, 1.2);
        put(runner, GOLD, [side * 0.07, 0.4, -0.1], (piece) => {
            piece.rotation.set(0, Math.PI / 2, 0);
            piece.rotation.z = -2.2;
        });
    }
    put(new BoxGeometry(0.16, 0.16, 0.22), '#7a5a3c', [0, 0.16, -0.12]);
    put(new BoxGeometry(0.17, 0.07, 0.28), RED, [0, 0.28, -0.1]);
    put(new BoxGeometry(0.17, 0.15, 0.03), RED, [0, 0.36, -0.235]);
    put(new TorusGeometry(0.045, 0.02, 6, 9, 4), GOLD, [0, 0.32, 0.06], (curl) => {
        curl.rotation.y = Math.PI / 2;
    });
    person(put, [0, 0.3, -0.12], {
        coat: '#b3262b',
        legs: '#b3262b',
        hair: WHITE,
        hat: { colour: '#b3262b', tall: 0.05, pointed: true },
        size: 1.2,
    });
    put(new SphereGeometry(0.03, 7, 6), WHITE, [0, 0.505, -0.09]);
    put(new SphereGeometry(0.14, 10, 8).scale(1, 1.25, 0.9), '#4e6b55', [0, 0.26, -0.37]);
    [RED, GOLD, '#2f55a4'].forEach((colour, i) =>
        gift([(i - 1) * 0.07, 0.4, -0.37], 0.06, colour, WHITE),
    );
    swag([-0.17, 0.14, 0.46], [0.17, 0.14, 0.46], 0.04, { thick: 0.025, bows: false });
}

// The one float of the street party, hung with paper stars and streamers.
function fiesta({ put, bulb }: Decor): void {
    base(put, 0.78, 0.36, 0.08, '#c8202c', '#f1c232');
    put(new CylinderGeometry(0.15, 0.17, 0.08, 14), '#1f8a4c', [0, 0.13, -0.1]);
    for (const [x, z] of [
        [-0.15, -0.28],
        [0.15, -0.28],
        [-0.15, 0.08],
        [0.15, 0.08],
    ] as const)
        put(new CylinderGeometry(0.009, 0.009, 0.4, 5), '#f1c232', [x, 0.29, z]);
    const colours = ['#e0452c', '#f1c232', '#1f8a4c', '#c43b7c', '#2f6fc4'];
    for (let i = 0; i < 22; i++) {
        const side = i % 2 ? 1 : -1;
        const flag = new BoxGeometry(0.004, 0.045, 0.03);
        put(flag, colours[i % 5] ?? RED, [side * 0.15, 0.46, -0.28 + (i / 22) * 0.36]);
    }
    for (const [x, y, z, size] of [
        [0, 0.5, -0.1, 0.06],
        [-0.09, 0.45, 0.04, 0.036],
        [0.09, 0.45, 0.04, 0.036],
    ] as const) {
        put(new IcosahedronGeometry(size, 0), '#e0452c', [x, y, z]);
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const at: Point = [
                x + Math.sin(angle) * size * 1.3,
                y + Math.cos(angle) * size * 1.3,
                z,
            ];
            put(new ConeGeometry(size * 0.4, size * 1.3, 5), colours[i % 5] ?? RED, at, (point) => {
                point.rotation.z = -angle;
            });
        }
        bulb([x, y, z + size], '#ffcf6a', 1.6);
    }
    const [red, green, blue] = ['#c8202c', '#1f8a4c', '#2f6fc4'];
    const straw = { colour: '#e2c06a', tall: 0.012 };
    person(put, [-0.08, 0.17, -0.08], { coat: blue, legs: '#ee9b20', skin: WHITE, hat: straw });
    person(put, [0, 0.17, -0.02], { coat: '#e8d8a0', legs: '#ee9b20', skin: green, hat: straw });
    person(put, [0.08, 0.17, -0.08], { coat: red, legs: '#ee9b20', skin: red, hat: straw });
    around(7, (angle, i) => {
        const at: Point = [Math.sin(angle) * 0.13, 0.12, 0.26 + Math.cos(angle) * 0.07];
        put(new IcosahedronGeometry(0.03, 0), colours[i % 5] ?? RED, at);
    });
}

// Each float faces the way it travels, along +z.
export const FLOATS = {
    opening,
    mailroom,
    frozen,
    gingerbreadBook,
    gingerbreadHouse,
    ballroom,
    spaceBlocks,
    jeep,
    cowboyBlocks,
    ornamentTree,
    santa,
    fiesta,
} as const satisfies Readonly<Record<string, (decor: Decor) => void>>;
export type FloatName = keyof typeof FLOATS;
