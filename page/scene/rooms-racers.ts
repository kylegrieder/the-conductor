import {
    BoxGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    PlaneGeometry,
    SphereGeometry,
    TorusGeometry,
} from 'three';

import type { Put } from './pieces';
import { noise, type RockPaint } from './rock-shapes';
import type { Dress, Stage } from './room';
import {
    addBoulder,
    addCave,
    addDrip,
    addLantern,
    alternate,
    arch,
    floor,
    grain,
} from './room-scenery';
import { addTimber } from './timber';

const rock = grain('#b0603f', '#87432c');
const ORNAMENT: RockPaint = { side: '#b0603f', ledge: '#cf8a5e', shade: '#7f3f2b' };

interface Motor {
    readonly colour: string;
    readonly tall?: number;
    readonly long?: number;
    readonly eyes?: string;
}

// A car with a face: eyes in its windscreen and a mouth in its bumper.
function addMotor(put: Put, { colour, tall = 0.1, long = 0.32, eyes = '#5aa0c8' }: Motor): void {
    const front = long / 2;
    put(new BoxGeometry(0.16, tall * 0.55, long), colour, [0, tall * 0.5, 0]);
    put(new BoxGeometry(0.13, tall * 0.5, long * 0.42), colour, [0, tall, -long * 0.08]);
    put(new BoxGeometry(0.12, tall * 0.42, 0.01), '#f4f4ee', [0, tall, long * 0.135]);
    for (const x of [-0.028, 0.028]) {
        put(new SphereGeometry(0.014, 7, 6), eyes, [x, tall, long * 0.145]);
        put(new SphereGeometry(0.007, 6, 5), '#15110f', [x, tall, long * 0.145 + 0.01]);
    }
    put(new BoxGeometry(0.1, 0.012, 0.01), '#2b1a18', [0, tall * 0.34, front + 0.004]);
    for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
    ] as const) {
        const wheel = new CylinderGeometry(0.034, 0.034, 0.03, 10).rotateZ(Math.PI / 2);
        put(wheel, '#1c1b1b', [x * 0.08, 0.034, z * long * 0.3]);
    }
}

function addHeadlights(stage: Stage, along: number, aside: number, up: number, wide: number): void {
    const put = stage.glow(along, aside, up);
    for (const x of [-wide, wide]) put(new SphereGeometry(0.024, 8, 6), '#fff6d8', [x, 0, 0]);
    stage.lamp(along, aside * 0.7, up, { colour: '#fff0c8', reach: 1.3, power: 1.5 });
}

// The desert at night: Mack on the road, a train at the crossing and the Sheriff behind his billboard.
function addDesert(stage: Stage): void {
    const mack = stage.place(1.9, -0.72);
    mack(new BoxGeometry(0.26, 0.36, 0.3), '#b3221f', [0, 0.24, 0]);
    mack(new BoxGeometry(0.22, 0.1, 0.01), '#f4f4ee', [0, 0.34, 0.155]);
    mack(new BoxGeometry(0.2, 0.12, 0.02), '#c9ccd0', [0, 0.16, 0.16]);
    addHeadlights(stage, 1.9, -0.53, 0.14, 0.1);
    const train = stage.place(3.1, 0.8);
    for (const x of [-0.45, 0, 0.45]) {
        train(new BoxGeometry(0.4, 0.24, 0.18), x ? '#7a5b3c' : '#2f4a5a', [x, 0.2, 0]);
    }
    const signal = stage.glow(2.75, 0.45, 0.3);
    for (const x of [-0.04, 0.04]) signal(new SphereGeometry(0.018, 7, 5), '#ff2a1c', [x, 0, 0]);
    stage.lamp(2.75, 0.4, 0.3, { colour: '#ff3a28', reach: 0.9, power: 1.4 });
    const board = stage.place(4.1, -0.75);
    board(new BoxGeometry(0.5, 0.24, 0.02), '#d8c08a', [0, 0.34, 0]);
    for (const x of [-0.2, 0.2]) board(new BoxGeometry(0.02, 0.3, 0.02), '#5b4030', [x, 0.12, 0]);
    addMotor(stage.place(4.5, -0.55, 0, 1, 0.5), { colour: '#1e1f24', eyes: '#9a7a4a' });
    const beacon = stage.glow(4.5, -0.55, 0.15);
    beacon(new BoxGeometry(0.06, 0.02, 0.02), '#ff4a36', [0, 0, 0]);
    stage.lamp(4.4, -0.4, 0.4, { colour: '#ffd9a0', reach: 1.2, power: 1.4 });
}

function addTractor(put: Put, tipped: boolean): void {
    const lean = tipped ? 0.9 : 0;
    put(new BoxGeometry(0.09, 0.09, 0.17), '#5c7f4a', [0, 0.1, 0], (piece) => piece.rotateX(-lean));
    put(new BoxGeometry(0.08, 0.05, 0.02), '#f0efe4', [0, 0.14 + lean * 0.06, 0.07]);
    for (const x of [-0.06, 0.06]) {
        const wheel = new CylinderGeometry(0.06, 0.06, 0.03, 10).rotateZ(Math.PI / 2);
        put(wheel, '#201d1c', [x, 0.06, -0.06]);
    }
}

// Tractors asleep in their field, with Mater beside them and Frank awake behind.
function addField(stage: Stage): void {
    for (const [along, aside, tipped] of [
        [5.2, 0.55, false],
        [5.5, 0.8, true],
        [5.8, 0.58, false],
        [6.1, 0.85, false],
        [5.4, -0.7, true],
        [5.95, -0.6, false],
    ] as const) {
        addTractor(stage.place(along, aside), tipped);
    }
    addMotor(stage.place(4.95, 0.5, 0, 1, -0.5), { colour: '#8a5a38', eyes: '#5f9a58' });
    const frank = stage.place(6.7, 0.78);
    frank(new BoxGeometry(0.5, 0.3, 0.3), '#b0332a', [0, 0.28, 0]);
    frank(
        new CylinderGeometry(0.07, 0.07, 0.62, 9).rotateZ(Math.PI / 2),
        '#8c8f92',
        [0, 0.08, 0.2],
    );
    addHeadlights(stage, 6.7, 0.6, 0.38, 0.14);
    stage.lamp(5.6, 0, 0.8, { colour: '#8fb0ff', reach: 1.5, power: 1.1 });
}

const NEON = ['#39d0ff', '#ff4f8b', '#ffd23e', '#5cf08a', '#ff7a2e'] as const;

function addShop(stage: Stage, along: number, aside: number, i: number): void {
    const put = stage.place(along, aside);
    const glow = stage.glow(along, aside);
    const [wall, neon] = [
        ['#8fa9a8', '#b98e6a', '#8f6f86', '#a8a07c'][i % 4] ?? '#999',
        NEON[i % NEON.length] ?? NEON[0],
    ];
    const tall = 0.34 + 0.1 * noise(i, 2);
    put(new BoxGeometry(0.58, tall, 0.2), wall, [0, tall / 2, -0.08]);
    glow(new PlaneGeometry(0.17, 0.12), '#ffdf9a', [-0.15, 0.16, 0.024]);
    glow(new PlaneGeometry(0.17, 0.12), '#ffdf9a', [0.12, 0.16, 0.024]);
    for (const up of [tall - 0.02, tall - 0.06]) {
        glow(new BoxGeometry(0.58, 0.012, 0.012), neon, [0, up, 0.03]);
    }
    glow(new TorusGeometry(0.06, 0.008, 5, 14), neon, [0.1, tall + 0.08, 0]);
    stage.lamp(along, aside * 0.72, 0.34, { colour: neon, reach: 0.85, power: 1.5 });
}

// The lights of Radiator Springs, then new tires at Luigi's before the race.
function addMainStreet(stage: Stage): void {
    [7.5, 8.2, 8.9].forEach((along, i) => {
        addShop(stage, along, 0.86, i);
        addShop(stage, along, -0.86, i + 2);
    });
    const friends = [
        { colour: '#4f8f86', tall: 0.17 },
        { colour: '#5f6b3f' },
        { colour: '#3a3236' },
        { colour: '#b8302a', tall: 0.15 },
    ];
    friends.forEach((friend, i) =>
        addMotor(stage.place(7.5 + i * 0.42, i % 2 ? 0.5 : -0.5, 0, 1, i % 2 ? 0.5 : -0.5), friend),
    );
    addMotor(stage.place(9.5, 0.5, 0, 1, 0.4), { colour: '#d0201c' });
    addMotor(stage.place(9.5, -0.5, 0, 1, -0.4), { colour: '#6fb4dc' });
    stage.lamp(9.5, 0, 0.5, { colour: '#ffe0b0', reach: 1.1, power: 1.5 });
}

function addTireShop(stage: Stage): void {
    const along = 10.5;
    stage.place(along, -0.8)(new BoxGeometry(1, 0.8, 0.03), '#d9c9a0', [0, 0.35, 0]);
    stage.place(along, -0.78)(new BoxGeometry(0.5, 0.34, 0.02), '#9fb7c0', [0, 0.28, 0]);
    for (let i = 0; i < 12; i++) {
        const put = stage.place(along - 0.5 + (i % 4) * 0.33, 0.66 + 0.1 * (i % 2));
        const tire = new TorusGeometry(0.052, 0.022, 6, 12).rotateX(Math.PI / 2);
        put(tire, i % 4 === 1 ? '#e9e6dc' : '#242222', [0, 0.02 + Math.floor(i / 4) * 0.045, 0]);
    }
    for (const side of [-0.42, 0.42]) {
        const fold = stage.place(11.1, side);
        for (const z of [-0.12, -0.04, 0.04, 0.12]) {
            fold(new CylinderGeometry(0.03, 0.035, 0.75, 7), '#b01c22', [0, 0.35, z]);
        }
    }
    stage.lamp(along, 0, 0.6, { colour: '#ffe7bd', reach: 1.3, power: 1.8 });
    addMotor(stage.place(12.2, 0.62, 0.12, 1, 0.3), { colour: '#27406e', long: 0.36 });
    stage.place(12.2, 0.62)(new CylinderGeometry(0.04, 0.05, 0.13, 8), '#8d9196', [0, 0.06, 0]);
    stage.lamp(12.2, 0.3, 0.5, { colour: '#dfe9ff', reach: 1, power: 1.5 });
}

// Luigi and Guido at the start of the race, under a checkered banner.
function addStartLine(stage: Stage): void {
    const along = stage.length - 0.7;
    addMotor(stage.place(along - 0.5, 0.48, 0, 0.8, 0.6), { colour: '#e9c53a', long: 0.22 });
    addMotor(stage.place(along - 0.4, -0.46, 0, 0.7, -0.6), { colour: '#4f8fc4', long: 0.16 });
    for (const side of [-0.55, 0.55]) {
        stage.place(along, side)(new BoxGeometry(0.04, 0.8, 0.04), '#8c8f92', [0, 0.4, 0]);
    }
    for (let i = 0; i < 26; i++) {
        const [column, row] = [Math.floor(i / 2), i % 2];
        const colour = (column + row) % 2 ? '#f2f0ea' : '#1d1c1c';
        const at = [0, 0.78 - row * 0.08, (column - 6) * 0.084] as const;
        stage.place(along, 0.0001)(new BoxGeometry(0.02, 0.08, 0.084), colour, [...at]);
    }
    for (const back of [0.2, 1.1]) {
        stage.lamp(along - back, 0, 0.7, { colour: '#fff1d6', reach: 1.5, power: 1.6 });
    }
}

const town: Dress = {
    ambient: '#1d2338',
    build(stage) {
        const night = (_: number, __: number, up: number) =>
            new Color('#33406e').lerp(new Color('#0e1226'), Math.min(1, up * 1.1));
        stage.wall({ section: arch(1.05, 1.15, -0.05, 13), paint: night, shines: true });
        stage.wall({ section: floor(1.05, -0.005), paint: grain('#8a5a42', '#74493a') });
        stage.wall({
            section: [
                [0.3, 0.004],
                [-0.3, 0.004],
            ],
            paint: grain('#3d3b40', '#47444a'),
        });
        alternate(stage, 0.17, (along, side, i) => {
            const [aside, up] = [side * (0.35 + 0.45 * noise(i, 3)), 0.72 + 0.16 * noise(i, 4)];
            stage.glow(along, aside, up)(new SphereGeometry(0.005, 4, 3), '#e8eeff', [0, 0, 0]);
            if (along < 7 && i % 3 === 0) {
                const put = stage.place(along, side * 0.95);
                addBoulder(put, ORNAMENT, 0.2 + 0.4 * noise(i, 5), 0.16, i);
            }
        });
        addDesert(stage);
        addField(stage);
        addMainStreet(stage);
        addTireShop(stage);
        addStartLine(stage);
    },
};

// Stalactites in the shape of old cars' tail lights, which glow over the way back to the station.
const caverns: Dress = {
    ambient: '#33201c',
    build(stage) {
        addCave(stage, { half: 0.95, high: 1.05 }, grain('#a8644a', '#7c4433'));
        const station = stage.length - 2.4;
        alternate(stage, 0.2, (along, side, i) => {
            if (along > station) return;
            const [aside, tall] = [side * (0.18 + 0.55 * noise(i, 1)), 0.16 + 0.2 * noise(i, 2)];
            addDrip(stage.place(along, aside, 0.92), '#b9805f', tall, 0.055);
            const colour = i % 5 === 0 ? '#ffb02e' : '#ff3b24';
            const light = new ConeGeometry(0.03, 0.09, 7).rotateX(Math.PI);
            stage.glow(along, aside, 0.9 - tall)(light, colour, [0, 0, 0]);
            if (i % 2) stage.lamp(along, aside, 0.8 - tall, { colour, reach: 0.9, power: 1 });
            addDrip(stage.place(along, side * 0.72, -0.05), '#a46a50', tall, 0.07, true);
        });
        addMotor(stage.place(station * 0.55, 0.52, 0, 1, 0.3), { colour: '#d0201c' });
        addMotor(stage.place(station * 0.55 + 0.45, 0.52, 0, 1, 0.3), {
            colour: '#8a5a38',
            eyes: '#5f9a58',
        });
        stage.lamp(station * 0.6, 0.1, 0.5, { colour: '#ffe2b8', reach: 1.2, power: 1.6 });
        // The platform at the station, under its lanterns
        alternate(stage, 0.45, (along, side) => {
            if (along < station) return;
            addLantern(stage, along, side * 0.5, 0.55, 1.2);
            const put = stage.place(along, side * 0.42);
            addTimber(put, '#7b5a3a', [-0.3, 0.14, 0], [0.3, 0.14, 0], 0.02);
        });
    },
};

export const ROOMS_OF_THE_RACE = {
    cave: {
        ambient: '#3a251c',
        build(stage) {
            addCave(stage, { half: 0.36, high: 0.55 }, rock);
            alternate(stage, 0.5, (along, side) =>
                addLantern(stage, along, side * 0.27, 0.34, 0.9),
            );
        },
    },
    launch: {
        ambient: '#3a251c',
        build(stage) {
            addCave(stage, { half: 0.5, high: 0.6, rough: 0.14 }, rock);
            alternate(stage, 0.45, (along, side) =>
                addLantern(stage, along, side * 0.42, 0.34, 0.9),
            );
        },
    },
    town,
    caverns,
} as const satisfies Record<string, Dress>;
