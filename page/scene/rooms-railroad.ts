import {
    CircleGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import { addBeast, addSpike, limb } from './beasts';
import type { Put } from './pieces';
import { noise, type RockPaint } from './rock-shapes';
import type { Dress, Section, Stage } from './room';
import { addBoulder, addBush, blended } from './room-scenery';

const [NEAR, BACK, TOP] = [0.42, 1.9, 1.55];
const ROWS = 26;
const BACKDROP: Section = Array.from({ length: ROWS + 1 }, (_, i) => [
    BACK,
    -0.12 + ((TOP + 0.12) * i) / ROWS,
]);
const GROUND: Section = Array.from({ length: 8 }, (_, i) => [NEAR + ((BACK - NEAR) * i) / 7, 0]);

type Stops = readonly (readonly [at: number, colour: string])[];

// Smooth hills between 0 and 1, which stand in for a painted skyline.
const ridge = (along: number, seed: number): number =>
    0.5 + 0.28 * Math.sin(along * 1.3 + seed) + 0.22 * Math.sin(along * 3.1 + seed * 2.3);

// A dark carriage house with one long side open on the scene.
function addTheatre(stage: Stage): void {
    const dark = () => '#17130f';
    stage.wall({
        section: [
            [-0.45, -0.1],
            [-0.45, 0.9],
        ],
        paint: dark,
    });
    stage.wall({
        section: [
            [-0.45, 0.9],
            [NEAR, 0.9],
            [NEAR, 0.78],
        ],
        paint: dark,
    });
    stage.wall({
        section: [
            [NEAR, 0.85],
            [BACK, TOP],
        ],
        paint: dark,
    });
    stage.wall({
        section: [
            [NEAR, 0.06],
            [NEAR, -0.1],
            [-0.45, -0.1],
        ],
        paint: dark,
    });
}

function addLights(stage: Stage, colours: Stops): void {
    for (let along = 0.4; along < stage.length; along += 0.9) {
        const colour = blended(colours, along / stage.length);
        stage.lamp(along, 0.9, 1.1, { colour, reach: 1.7, power: 1.5 });
    }
}

const CANYON_SKY: Stops = [
    [0, '#f2b48a'],
    [0.16, '#f7d3b0'],
    [0.3, '#8fc3e6'],
    [0.46, '#86b4d8'],
    [0.58, '#566075'],
    [0.7, '#6d7a90'],
    [0.8, '#f08a4a'],
    [0.9, '#c4553f'],
    [1, '#4a3a63'],
];
const CANYON_LIGHT: Stops = [
    [0, '#ffd9b8'],
    [0.3, '#fff3dc'],
    [0.6, '#9fb0cc'],
    [0.8, '#ffb070'],
    [1, '#a586b8'],
];
const STRATA = ['#b5573a', '#cf7d52', '#a84c38', '#dba072', '#96452f'] as const;
const CANYON_ROCK: RockPaint = { side: '#bd6a47', ledge: '#dba57c', shade: '#8f4632' };

// Three rows of mesas under a sky that goes from sunrise through a storm to dusk.
function canyonAt(length: number) {
    return (along: number, _: number, up: number): Color => {
        const share = along / length;
        const sky = blended(CANYON_SKY, share);
        const hazy = (by: number) => {
            const band =
                STRATA[Math.floor((up + 0.06 * ridge(along, 9)) * 14 + 20) % STRATA.length];
            return new Color(band).lerp(sky, by);
        };
        const flat = (seed: number) => Math.round(ridge(along, seed) * 4) / 4;
        if (up < 0.16 + 0.26 * flat(1)) return hazy(0.12);
        if (up < 0.42 + 0.26 * flat(4)) return hazy(0.38);
        if (up < 0.66 + 0.16 * flat(7)) return hazy(0.62);
        return sky.lerp(new Color('#ffffff'), Math.max(0, 0.9 - up) * 0.25);
    };
}

function addRainbow(stage: Stage, along: number): void {
    ['#e0574e', '#eda04c', '#eedb62', '#6fc77a', '#5b8fdc', '#8f6ac8'].forEach((colour, i) => {
        const bow = new TorusGeometry(0.72 - i * 0.022, 0.011, 4, 30, Math.PI);
        stage.glow(along, BACK - 0.06, 0.52)(bow, colour, [0, 0, 0]);
    });
}

function addAspen(put: Put, tall: number): void {
    put(new CylinderGeometry(0.008, 0.012, tall, 5), '#e9e3d3', [0, tall / 2, 0]);
    put(new SphereGeometry(tall * 0.24, 7, 6).scale(1, 1.5, 1), '#e8b53a', [0, tall * 0.9, 0]);
}

function addPine(put: Put, tall: number, snowy: boolean): void {
    for (const [up, wide] of [
        [0.35, 0.24],
        [0.6, 0.18],
        [0.82, 0.11],
    ] as const) {
        const colour = snowy && up > 0.5 ? '#e6edf2' : '#3d6b4b';
        put(new ConeGeometry(tall * wide, tall * 0.4, 7), colour, [0, tall * up, 0]);
    }
}

const DEER = {
    colour: '#a8794d',
    long: 0.13,
    leg: 0.1,
    girth: 0.032,
    neck: [0.04, 0.075],
} as const;
const LION = {
    colour: '#c99a5e',
    long: 0.13,
    leg: 0.055,
    girth: 0.03,
    neck: [0.045, 0.02],
    tail: [-0.11, 0.05],
} as const;
const SHEEP = {
    colour: '#9d8163',
    long: 0.1,
    leg: 0.07,
    girth: 0.038,
    neck: [0.04, 0.06],
} as const;

function addCanyonAnimals(stage: Stage): void {
    const at = (share: number) => share * stage.length;
    for (const [share, aside, turn] of [
        [0.24, 0.85, 0.2],
        [0.28, 1.05, 2.8],
        [0.32, 0.8, 0.1],
    ] as const) {
        const put = stage.place(at(share), aside, 0, 1, turn);
        addBeast(put, DEER);
        for (const z of [-0.015, 0.015])
            addSpike(put, '#d9c19a', [0.1, 0.23, 0.005, z], 0.06, -0.3);
    }
    for (const [share, aside, up, turn] of [
        [0.42, 0.85, 0.02, 0.2],
        [0.45, 0.95, 0.02, 3],
        [0.47, 1.15, 0.14, 0.1],
        [0.6, 0.9, 0.16, 0.1],
    ] as const) {
        if (up > 0.1)
            addBoulder(stage.place(at(share), aside), CANYON_ROCK, up + 0.01, 0.15, share * 9);
        addBeast(stage.place(at(share), aside, up, 1, turn), LION);
    }
    for (let i = 0; i < 4; i++) {
        const put = stage.place(at(0.76) + i * 0.17, 0.8 + 0.12 * (i % 2));
        const body = new SphereGeometry(0.034, 8, 6);
        put(body, '#4a3226', [0, 0.06, 0]);
        put(new CircleGeometry(0.06, 9, 0, Math.PI), '#7a4a2e', [-0.03, 0.06, 0]);
        limb(put, '#b5473a', [
            [0.03, 0.08, 0.009],
            [0.045, 0.12, 0.011],
        ]);
    }
    for (const [share, aside, up] of [
        [0.9, 0.9, 0.24],
        [0.93, 1.1, 0.32],
        [0.955, 0.85, 0.12],
    ] as const) {
        addBoulder(stage.place(at(share), aside), CANYON_ROCK, up, 0.15, share * 31);
        const put = stage.place(at(share), aside, up);
        addBeast(put, SHEEP);
        for (const z of [-0.022, 0.022]) {
            put(new TorusGeometry(0.02, 0.008, 5, 9, 4.4), '#d8c8a8', [0.08, 0.16, z]);
        }
    }
}

const canyon: Dress = {
    ambient: '#4b4038',
    build(stage) {
        const { length } = stage;
        addTheatre(stage);
        stage.wall({ section: BACKDROP, paint: canyonAt(length), shines: true });
        stage.wall({
            section: GROUND,
            paint: (along, aside) => {
                const snow = Math.max(0, 1 - along / (length * 0.2));
                const sand = new Color('#c98a5e').lerp(new Color('#a8623f'), noise(along, aside));
                return sand.lerp(new Color('#f1f4f8'), Math.min(1, snow * 2.4));
            },
        });
        addLights(stage, CANYON_LIGHT);
        addRainbow(stage, length * 0.66);
        for (let i = 0; i < 46; i++) {
            const along = (i / 46) * length;
            const [share, aside] = [along / length, 0.62 + 1.05 * noise(i, 3)];
            const put = stage.place(along, aside);
            const tall = 0.24 + 0.22 * noise(i, 6);
            if (share < 0.18 && i % 2) addPine(put, tall, true);
            else if (share > 0.2 && share < 0.42 && i % 3) addAspen(put, tall);
            else if (i % 3 === 0) addBoulder(put, CANYON_ROCK, tall * 0.7, 0.1, i);
            else addBush(put, '#77854d', 0.035);
        }
        addCanyonAnimals(stage);
    },
};

const PRIMEVAL_SKY: Stops = [
    [0, '#2f4a44'],
    [0.14, '#4c6b58'],
    [0.28, '#8fb6a8'],
    [0.45, '#b7c9b4'],
    [0.58, '#e2c48e'],
    [0.74, '#e0a765'],
    [0.84, '#a8482c'],
    [1, '#4a1613'],
];
const PRIMEVAL_LIGHT: Stops = [
    [0, '#8fc0a0'],
    [0.3, '#dff0dc'],
    [0.6, '#ffe2ae'],
    [0.8, '#ff9a58'],
    [1, '#ff5a30'],
];
const SLATE: RockPaint = { side: '#7c7467', ledge: '#9c9484', shade: '#534d45' };

// Far hills in mist, which become smoking volcanoes at the end.
function primevalAt(length: number) {
    return (along: number, _: number, up: number): Color => {
        const share = along / length;
        const sky = blended(PRIMEVAL_SKY, share);
        const far = sky.clone().multiplyScalar(0.72);
        if (up < 0.22 + 0.24 * ridge(along, 2)) return sky.multiplyScalar(0.5);
        if (up < 0.48 + 0.26 * ridge(along, 5)) return far;
        return sky.lerp(new Color('#ffffff'), 0.12 * Math.max(0, 1 - up));
    };
}

function addVolcano(stage: Stage, along: number, tall: number): void {
    const put = stage.place(along, BACK - 0.2);
    put(new CylinderGeometry(0.1, 0.55, tall, 9, 1, true), '#3a2824', [0, tall / 2, -0.1]);
    const glow = stage.glow(along, BACK - 0.2);
    glow(new SphereGeometry(0.11, 8, 6), '#ffb03a', [0, tall, -0.1]);
    [-0.16, 0.02, 0.2].forEach((x, i) => {
        limb(glow, i === 1 ? '#ff8a2a' : '#ff5a1c', [
            [x * 0.3, tall, 0.02, 0],
            [x * 1.1, tall * 0.55, 0.025, 0.2],
            [x * 1.6, 0.05, 0.035, 0.48],
        ]);
    });
    stage.lamp(along, BACK - 0.5, 0.4, { colour: '#ff5a20', reach: 1.5, power: 1.8 });
}

function addEdaphosaurus(put: Put): void {
    const colour = '#6f8a52';
    addBeast(put, {
        colour,
        long: 0.24,
        leg: 0.06,
        girth: 0.055,
        neck: [0.07, -0.01],
        tail: [-0.26, -0.05],
    });
    for (let i = 0; i < 9; i++) {
        const x = -0.14 + i * 0.035;
        const tall = 0.2 * Math.sin((Math.PI * (i + 1)) / 10) + 0.03;
        addSpike(put, i % 2 ? '#b0603c' : '#c97a48', [x, 0.13, 0.035], tall, 0, 0.18);
    }
}

function addBrontosaurus(put: Put, lean: number): void {
    const colour = '#6d7d70';
    limb(put, colour, [
        [-0.62, 0.05, 0.02],
        [-0.38, 0.14, 0.06],
        [-0.12, 0.2, 0.14],
        [0.1, 0.2, 0.14],
        [0.26, 0.34, 0.07],
        [0.34 + lean * 0.4, 0.58, 0.045],
        [0.4 + lean, 0.78, 0.035],
        [0.47 + lean, 0.79, 0.04],
        [0.53 + lean, 0.76, 0.022],
    ]);
    for (const [x, z] of [
        [-0.14, 0.09],
        [0.12, 0.09],
    ] as const) {
        limb(put, colour, [
            [x, 0.16, 0.05, z],
            [x, -0.05, 0.045, z],
        ]);
    }
}

function addPteranodon(put: Put, flying: boolean): void {
    limb(put, '#8a6a4c', [
        [-0.05, 0.05, 0.012],
        [0, 0.06, 0.024],
        [0.06, 0.1, 0.014],
        [0.15, 0.09, 0.004],
    ]);
    addSpike(put, '#a5573a', [0.06, 0.105, 0.01], 0.08, -1.1);
    for (const side of [-1, 1]) {
        const wing = new CircleGeometry(flying ? 0.24 : 0.12, 3, 0, 2.2);
        put(wing, '#9c7a58', [0, 0.07, side * 0.02], (piece) => {
            piece.rotateX((side * (flying ? 1.25 : 0.35)) as number);
            piece.rotateZ(0.5);
        });
    }
}

function addTriceratops(put: Put): void {
    const colour = '#8a7f63';
    addBeast(put, {
        colour,
        long: 0.28,
        leg: 0.1,
        girth: 0.085,
        neck: [0.11, 0.01],
        head: 0.06,
        tail: [-0.2, -0.08],
    });
    const frill = new CylinderGeometry(0.11, 0.07, 0.02, 10);
    put(frill, '#a5764f', [0.19, 0.2, 0], (piece) => piece.rotateZ(1.2));
    for (const z of [-0.03, 0.03]) addSpike(put, '#eadfc4', [0.27, 0.2, 0.01, z], 0.12, 0.9);
    addSpike(put, '#eadfc4', [0.33, 0.16, 0.01], 0.05, 0.6);
}

function addOrnithomimus(put: Put, drinking: boolean): void {
    const colour = '#b08b5c';
    limb(put, colour, [
        [-0.24, 0.2, 0.006],
        [-0.08, 0.2, 0.028],
        [0.02, 0.2, 0.038],
        ...(drinking
            ? ([
                  [0.1, 0.16, 0.016],
                  [0.15, 0.05, 0.012],
                  [0.19, 0.03, 0.014],
              ] as const)
            : ([
                  [0.08, 0.28, 0.016],
                  [0.1, 0.37, 0.013],
                  [0.14, 0.38, 0.015],
              ] as const)),
    ]);
    for (const z of [-0.022, 0.022]) {
        limb(put, colour, [
            [0, 0.18, 0.018, z],
            [0.03, 0.1, 0.01, z],
            [0, 0, 0.008, z],
        ]);
    }
}

function addTyrannosaurus(put: Put): void {
    const colour = '#6b4a38';
    limb(put, colour, [
        [-0.5, 0.18, 0.012],
        [-0.22, 0.26, 0.055],
        [0, 0.34, 0.1],
        [0.14, 0.48, 0.075],
        [0.2, 0.58, 0.055],
        [0.28, 0.61, 0.058],
        [0.38, 0.6, 0.035],
    ]);
    limb(put, colour, [
        [0.22, 0.54, 0.03],
        [0.35, 0.52, 0.018],
    ]);
    for (const z of [-0.07, 0.07]) {
        limb(put, colour, [
            [0, 0.3, 0.06, z],
            [0.06, 0.16, 0.035, z],
            [0, 0.06, 0.024, z],
            [0.06, 0.01, 0.022, z],
        ]);
        limb(put, colour, [
            [0.16, 0.42, 0.016, z],
            [0.22, 0.38, 0.01, z],
        ]);
    }
}

function addStegosaurus(put: Put): void {
    addBeast(put, {
        colour: '#5f6b48',
        long: 0.3,
        leg: 0.09,
        girth: 0.085,
        neck: [0.13, -0.05],
        head: 0.03,
        tail: [-0.3, 0.06],
    });
    for (let i = 0; i < 8; i++) {
        const x = -0.26 + i * 0.065;
        const tall = 0.05 + 0.09 * Math.sin((Math.PI * (i + 0.6)) / 8);
        addSpike(put, '#b06a3c', [x, 0.2, 0.04], tall, 0, 0.25);
    }
    for (const lean of [-0.5, -1.1]) addSpike(put, '#e8dcc0', [-0.42, 0.21, 0.01], 0.09, lean);
}

function addFern(put: Put, colour: string, size: number): void {
    for (let i = 0; i < 6; i++) {
        addSpike(put, colour, [0, 0, size * 0.1], size, -1.1 + i * 0.44, 0.4);
    }
}

function addPrimevalAnimals(stage: Stage): void {
    addEdaphosaurus(stage.place(1, 0.85));
    addEdaphosaurus(stage.place(1.9, 1.15, 0, 0.9, Math.PI));
    addBrontosaurus(stage.place(3.5, 1.2), 0.04);
    addBrontosaurus(stage.place(4.5, 1.45, 0, 0.9, Math.PI), -0.1);
    for (const [along, aside] of [
        [3, 0.75],
        [4.1, 0.8],
        [4.6, 0.7],
    ] as const) {
        addBrontosaurus(stage.place(along, aside, 0, 0.34, along), 0);
    }
    for (const [along, aside, up, flying] of [
        [5.9, 1.2, 0.52, false],
        [6.5, 1, 0.66, true],
        [7, 1.3, 0.62, false],
        [7.3, 0.9, 0.72, true],
    ] as const) {
        if (!flying) addBoulder(stage.place(along, aside), SLATE, up, 0.22, along);
        addPteranodon(stage.place(along, aside, up), flying);
    }
    addTriceratops(stage.place(8.1, 1.05));
    addTriceratops(stage.place(9.1, 1, 0, 0.9, Math.PI));
    for (let i = 0; i < 6; i++) {
        const put = stage.place(8.45 + (i % 3) * 0.09, 0.7 + Math.floor(i / 3) * 0.09);
        put(new SphereGeometry(0.03, 8, 6).scale(1, 1.3, 1), '#e8dfc6', [0, 0.025, 0]);
    }
    for (const [along, drinking, turn] of [
        [10.1, true, 0],
        [10.9, true, Math.PI],
        [11.2, false, 0.4],
    ] as const) {
        addOrnithomimus(stage.place(along, 0.95, 0, 1, turn), drinking);
    }
    addTyrannosaurus(stage.place(13.4, 1));
    addStegosaurus(stage.place(12.7, 0.95, 0, 1, Math.PI));
}

function addPrimevalGround(stage: Stage): void {
    const lush = (along: number) => along < 9.3;
    stage.wall({
        section: GROUND,
        paint: (along, aside) => {
            const [a, b] = lush(along) ? ['#4f5f38', '#67703f'] : ['#b58a5a', '#8f6240'];
            return new Color(a).lerp(new Color(b), noise(along * 3, aside * 7));
        },
    });
    for (const [along, aside, wide, colour] of [
        [1.5, 0.75, 0.3, '#3b5a4c'],
        [3.2, 1.05, 0.6, '#5c9a98'],
        [4.3, 1.05, 0.6, '#5c9a98'],
        [10.5, 0.85, 0.2, '#6f9a90'],
    ] as const) {
        const water = new CircleGeometry(wide, 18).rotateX(-Math.PI / 2);
        stage.glow(along, aside, 0.008)(water, colour, [0, 0, 0]);
    }
    for (let i = 0; i < 60; i++) {
        const along = (i / 60) * stage.length;
        const put = stage.place(along, 0.55 + 1.1 * noise(i, 8));
        if (lush(along)) addFern(put, i % 2 ? '#4f8a45' : '#6b9a4a', 0.1 + 0.12 * noise(i, 2));
        else if (i % 3 === 0) addBoulder(put, SLATE, 0.1 + 0.12 * noise(i, 4), 0.08, i);
    }
    const bones = stage.place(11.5, 0.68);
    for (let i = 0; i < 6; i++) {
        bones(
            new TorusGeometry(0.05, 0.006, 4, 8, Math.PI),
            '#e9dec6',
            [i * 0.035, 0, 0],
            (piece) => piece.rotateY(Math.PI / 2),
        );
    }
}

const primeval: Dress = {
    ambient: '#3a3a33',
    build(stage) {
        addTheatre(stage);
        stage.wall({ section: BACKDROP, paint: primevalAt(stage.length), shines: true });
        addPrimevalGround(stage);
        addLights(stage, PRIMEVAL_LIGHT);
        addVolcano(stage, 12.3, 0.8);
        addVolcano(stage, 13.9, 1);
        addPrimevalAnimals(stage);
    },
};

export const ROOMS_OF_THE_RAILROAD = { canyon, primeval } as const;
