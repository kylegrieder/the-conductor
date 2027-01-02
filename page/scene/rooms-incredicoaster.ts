import { BoxGeometry, ConeGeometry, SphereGeometry, TorusGeometry } from 'three';

import { limb } from './beasts';
import type { Put } from './pieces';
import { noise } from './rock-shapes';
import type { Dress, Stage } from './room';
import { alternate, arch, floor, grain } from './room-scenery';
import { addTimber, type Point } from './timber';

const [SUIT, SKIN, BLACK] = ['#d3222a', '#e9b48e', '#1d1a1c'] as const;

function addHead(put: Put, [x, y, z]: Point, size: number, hair: string): void {
    put(new SphereGeometry(size, 9, 7), SKIN, [x, y, z]);
    put(new SphereGeometry(size * 1.08, 9, 6, 0, Math.PI * 2, 0, 1.25), hair, [x, y + 0.004, z]);
    put(new BoxGeometry(size * 1.5, size * 0.5, size * 0.3), BLACK, [x, y, z + size * 0.85]);
    for (const side of [-0.4, 0.4]) {
        const eye = new SphereGeometry(size * 0.2, 6, 5);
        put(eye, '#ffffff', [x + side * size, y, z + size]);
    }
}

// Somebody in the family's red suit, running with their arms and legs flung out.
function addRunner(put: Put, hair: string): void {
    limb(put, SUIT, [
        [0, 0.12, 0.026],
        [0.02, 0.19, 0.03],
    ]);
    for (const [x, z] of [
        [0.08, 0.02],
        [-0.09, -0.02],
    ] as const) {
        limb(put, BLACK, [
            [0, 0.11, 0.018, z],
            [x, 0.06, 0.014, z],
            [x * 1.5, 0.02, 0.012, z],
        ]);
        limb(put, SUIT, [
            [0.02, 0.19, 0.013, z],
            [0.02 - x * 0.9, 0.16, 0.01, z],
        ]);
    }
    addHead(put, [0.03, 0.25, 0], 0.03, hair);
}

function addBaby(put: Put): void {
    limb(put, SUIT, [
        [0, 0, 0.032],
        [0, 0.03, 0.028],
    ]);
    addHead(put, [0, 0.085, 0], 0.036, SKIN);
    put(new ConeGeometry(0.008, 0.04, 5), BLACK, [0, 0.14, 0]);
}

function addTube(stage: Stage, wall: ReturnType<typeof grain>, lights: string): void {
    stage.wall({ section: arch(0.42, 0.66), paint: wall });
    stage.wall({ section: floor(0.42), paint: grain('#2b2a30', '#37353c') });
    for (let along = 0.15; along < stage.length; along += 0.45) {
        const put = stage.glow(along, 0.0001, 0.18);
        put(new TorusGeometry(0.4, 0.008, 4, 20, Math.PI), lights, [0, 0, 0], (ring) =>
            ring.rotateY(Math.PI / 2),
        );
        stage.lamp(along, 0, 0.55, { colour: lights, reach: 0.9, power: 0.8 });
    }
}

export const ROOMS_OF_THE_INCREDICOASTER = {
    // Dash runs beside the train after Jack-Jack, whose eyes fire beams
    dash: {
        ambient: '#3a3f63',
        build(stage) {
            addTube(stage, grain('#4d5a8c', '#414a78'), '#6a7bff');
            for (const along of [1.2, 2.6, 4]) {
                addRunner(stage.place(along, -0.31, 0.06), '#e6c24a');
                addBaby(stage.place(along + 0.7, 0.3, 0.3));
                const beam = stage.glow(along + 0.7, 0.3, 0.38);
                for (const x of [-0.014, 0.014]) {
                    addTimber(beam, '#59c8ff', [x, 0, 0.04], [x + 0.35, 0.16, 0.34], 0.007);
                }
                stage.lamp(along, 0, 0.3, { colour: '#dfe6ff', reach: 0.9, power: 1.2 });
            }
        },
    },
    // Elastigirl stretches the length of the tunnel, and Mr. Incredible holds out a cookie at its end
    stretch: {
        ambient: '#54413c',
        build(stage) {
            addTube(stage, grain('#8c5a4c', '#774a40'), '#ff8a5c');
            const { length } = stage;
            for (let along = 0.3; along < length - 1.3; along += 0.07) {
                const arm = stage.place(along, 0.33, 0.3 + 0.05 * Math.sin(along * 3));
                const glove = along > length - 1.5;
                arm(new BoxGeometry(0.09, 0.045, 0.045), glove ? BLACK : SUIT, [0, 0, 0]);
            }
            const her = stage.place(0.35, 0.3, 0.06);
            limb(her, SUIT, [
                [0, 0.1, 0.03],
                [0, 0.22, 0.034],
            ]);
            addHead(her, [0, 0.3, 0], 0.034, '#7a3f24');
            const him = stage.place(length - 0.7, -0.33, 0.05);
            limb(him, SUIT, [
                [0, 0.08, 0.04],
                [0, 0.22, 0.07],
            ]);
            limb(him, SUIT, [
                [0.07, 0.25, 0.026, 0],
                [0.1, 0.26, 0.022, 0.12],
            ]);
            addHead(him, [0, 0.33, 0], 0.036, '#e0bf62');
            const cookie = new SphereGeometry(0.035, 9, 6).scale(1, 1, 0.35);
            him(cookie, '#c08a4a', [0.1, 0.28, 0.16]);
            stage.lamp(length - 0.7, 0, 0.45, { colour: '#ffe6c4', reach: 1, power: 1.5 });
            stage.lamp(0.5, 0, 0.45, { colour: '#ffe6c4', reach: 1, power: 1.5 });
        },
    },
    // Jack-Jack in flames, and then the purple of Violet's force field
    flames: {
        ambient: '#4a2b2b',
        build(stage) {
            const half = stage.length / 2;
            stage.wall({
                section: arch(0.42, 0.66),
                paint: (along, aside, up) =>
                    (along < half ? grain('#a8482a', '#7d3020') : grain('#6a4aa0', '#4c3580'))(
                        along,
                        aside,
                        up,
                    ),
            });
            stage.wall({ section: floor(0.42), paint: grain('#2b2a30', '#37353c') });
            addBaby(stage.place(half * 0.7, 0.28, 0.26));
            for (let i = 0; i < 26; i++) {
                const put = stage.glow(half * 0.7 + 0.16 * (noise(i, 1) - 0.5), 0.33, 0.22);
                const colour = ['#ffce3a', '#ff7a1e', '#ff3d14'][i % 3] ?? '#ff7a1e';
                const flame = new ConeGeometry(0.022, 0.1 + 0.08 * noise(i, 2), 5);
                put(flame, colour, [0.12 * (noise(i, 3) - 0.5), 0.05 + 0.13 * noise(i, 4), -0.03]);
            }
            alternate(stage, 0.5, (along, side) => {
                const colour = along < half ? '#ff7a30' : '#a06bff';
                stage.lamp(along, side * 0.2, 0.4, { colour, reach: 1, power: 1.5 });
            });
            const her = stage.place(half * 1.5, -0.3, 0.06);
            limb(her, SUIT, [
                [0, 0.08, 0.022],
                [0, 0.18, 0.026],
            ]);
            addHead(her, [0, 0.25, 0], 0.03, '#26222e');
            for (const radius of [0.3, 0.36, 0.4]) {
                const ring = new TorusGeometry(radius, 0.006, 4, 24, Math.PI);
                stage.glow(half * 1.5 + radius, 0.0001, 0.15)(ring, '#c08bff', [0, 0, 0], (piece) =>
                    piece.rotateY(Math.PI / 2),
                );
            }
        },
    },
} as const satisfies Record<string, Dress>;
