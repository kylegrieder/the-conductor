import {
    BoxGeometry,
    CircleGeometry,
    CylinderGeometry,
    PlaneGeometry,
    SphereGeometry,
} from 'three';

import { addBeast } from './beasts';
import { noise, THUNDER } from './rock-shapes';
import type { Dress, Stage } from './room';
import {
    addBoulder,
    addCave,
    addDrip,
    addLantern,
    addShaft,
    alternate,
    grain,
} from './room-scenery';

const POOLS = ['#38d6c8', '#ffd23e', '#ff6a3c', '#e14bb0', '#4a8bff', '#6fe05a'] as const;
const rock = grain('#9c6246', '#74452f');

function addBat(stage: Stage, along: number, aside: number, up: number): void {
    const put = stage.place(along, aside, up);
    put(new SphereGeometry(0.014, 6, 5), '#3a2b33', [0, 0, 0]);
    for (const side of [-1, 1]) {
        const wing = new CircleGeometry(0.045, 3);
        put(wing, '#2e222a', [side * 0.035, 0.008, 0], (piece) => piece.rotateY(side * 0.5));
        const eye = new SphereGeometry(0.007, 6, 5);
        stage.glow(along, aside, up)(eye, '#ffb43a', [side * 0.007, 0.004, 0.013]);
    }
}

function addDynamite(stage: Stage, along: number, aside: number, up: number): void {
    const put = stage.place(along, aside, up);
    for (const x of [-0.022, 0, 0.022]) {
        put(new CylinderGeometry(0.011, 0.011, 0.09, 7), '#c3261e', [x, 0.045, 0]);
    }
    put(new BoxGeometry(0.07, 0.012, 0.028), '#e8dcc0', [0, 0.05, 0]);
    stage.glow(along, aside, up)(new SphereGeometry(0.009, 6, 5), '#ffe28a', [0, 0.115, 0]);
    stage.lamp(along, aside * 0.9, up + 0.13, { colour: '#ff9a3a', reach: 0.6, power: 1.6 });
}

export const ROOMS_OF_THUNDER = {
    bats: {
        ambient: '#5a3c30',
        build(stage) {
            addCave(stage, { half: 0.3, high: 0.5, rough: 0.2 }, rock);
            alternate(stage, 0.1, (along, side, i) =>
                addBat(stage, along, side * (0.06 + 0.14 * noise(i, 1)), 0.2 + 0.18 * noise(i, 2)),
            );
            alternate(stage, 0.9, (along) =>
                stage.lamp(along, 0, 0.3, { colour: '#c87a46', reach: 0.8, power: 0.8 }),
            );
        },
    },
    // Stalactites over pools in every colour, with a waterfall near the top
    pools: {
        ambient: '#2b2430',
        build(stage) {
            addCave(stage, { half: 0.85, high: 1 }, grain('#a77a62', '#7d5647'));
            alternate(stage, 0.24, (along, side, i) => {
                const colour = POOLS[Math.floor(i / 2) % POOLS.length] ?? POOLS[0];
                const pool = new CircleGeometry(0.15, 11).rotateX(-Math.PI / 2);
                stage.glow(along, side * 0.4, -0.045)(pool, colour, [0, 0, 0]);
                stage.lamp(along, side * 0.42, 0.06, { colour, reach: 0.75, power: 1.5 });
                const [away, tall] = [0.2 + 0.5 * noise(i, 4), 0.14 + 0.22 * noise(i, 5)];
                addDrip(stage.place(along, side * away, 0.86), '#d0a78d', tall, 0.045);
                addDrip(stage.place(along + 0.1, side * 0.6, -0.05), '#c0937a', tall, 0.06, true);
            });
            for (let along = 0.2; along < stage.length + 1; along += 0.6) {
                stage.lamp(along, 0, 0.8, { colour: '#8d6fd8', reach: 1.3, power: 0.9 });
            }
            const falls = stage.glow(stage.length * 0.72, 0.6, 0.38);
            for (let i = 0; i < 9; i++) {
                const colour = i % 3 ? '#4f93ad' : '#a9dcec';
                const tall = 0.72 + 0.14 * noise(i, 3);
                falls(new PlaneGeometry(0.03, tall), colour, [
                    i * 0.028 - 0.11,
                    0,
                    i % 2 ? 0 : 0.012,
                ]);
            }
        },
    },
    // Coyotes howl from the ledges before the second lift
    mine: {
        ambient: '#2d221d',
        build(stage) {
            addCave(stage, { half: 0.42, high: 0.66, rough: 0.2 }, rock);
            addShaft(stage, 0.25, 0.5, 0.7);
            alternate(stage, 1.2, (along, side, i) => {
                addLantern(stage, along, side * 0.22, 0.42, 1);
                if (i > 3) return;
                addBoulder(stage.place(along + 0.45, side * 0.33), THUNDER, 0.14, 0.1, i + 2);
                addBeast(stage.place(along + 0.45, side * 0.31, 0.13), {
                    colour: '#b08d66',
                    long: 0.075,
                    leg: 0.04,
                    girth: 0.02,
                    neck: [0.022, 0.05],
                    tail: [-0.05, -0.02],
                });
            });
        },
    },
    // The third lift, between charges whose fuses are burning
    blast: {
        ambient: '#35211a',
        build(stage) {
            addCave(stage, { half: 0.45, high: 0.7 }, grain('#a35f40', '#6f3d2a'));
            addShaft(stage, 0.27, 0.52, 0.6);
            alternate(stage, 0.42, (along, side, i) => {
                addDynamite(stage, along, side * 0.31, i % 3 ? 0.02 : 0.2);
                const crate = stage.place(along + 0.2, side * 0.33);
                crate(new BoxGeometry(0.1, 0.08, 0.08), '#9a713f', [0, 0, 0]);
            });
            for (const back of [0.25, 0.75, 1.25]) {
                const colour = '#ff7a2a';
                stage.lamp(stage.length - back, 0, 0.55, { colour, reach: 1.1, power: 2 });
            }
        },
    },
} as const satisfies Record<string, Dress>;
