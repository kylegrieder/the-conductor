import { BoxGeometry, ConeGeometry, OctahedronGeometry, SphereGeometry } from 'three';

import type { Put } from './pieces';
import type { Dress, Stage } from './room';
import { addCave, addDrip, alternate, grain } from './room-scenery';
import { noise } from './rock-shapes';

const ICE = ['#5fd0ff', '#8f7bff', '#58ffe0'] as const;

// A cluster of crystals that glows, and lights the ice round it.
function addCrystals(stage: Stage, along: number, side: number, i: number): void {
    const colour = ICE[i % ICE.length] ?? ICE[0];
    const put = stage.glow(along, side * 0.27, 0);
    for (let k = 0; k < 4; k++) {
        const tall = 0.07 + 0.09 * noise(i, k);
        const at = [(k - 1.5) * 0.045, tall * 0.5 - 0.04, 0.03 * noise(k, i)] as const;
        put(new OctahedronGeometry(0.022).scale(1, tall / 0.03, 1), colour, at, (crystal) => {
            crystal.rotation.z = (k - 1.5) * -0.22;
        });
    }
    stage.lamp(along, side * 0.2, 0.12, { colour, reach: 1, power: 1.1 });
}

// The Abominable Snowman, arms up and roaring.
function addSnowman(put: Put, glow: Put): void {
    const [fur, skin] = ['#e9eef2', '#6f8496'];
    put(new SphereGeometry(0.11, 9, 7).scale(1, 1.25, 0.8), fur, [0, 0.16, 0]);
    put(new SphereGeometry(0.065, 9, 7), fur, [0, 0.33, 0.02]);
    put(new SphereGeometry(0.045, 8, 6).scale(1, 1.1, 0.6), skin, [0, 0.325, 0.06]);
    put(new BoxGeometry(0.04, 0.028, 0.02), '#3a0f14', [0, 0.302, 0.082]);
    for (const side of [-1, 1]) {
        put(
            new SphereGeometry(0.036, 7, 5).scale(1, 3, 1),
            fur,
            [side * 0.13, 0.3, 0.03],
            (arm) => {
                arm.rotation.z = side * -0.5;
            },
        );
        put(new SphereGeometry(0.032, 7, 5), skin, [side * 0.18, 0.4, 0.05]);
        put(new ConeGeometry(0.005, 0.014, 4), '#ffffff', [side * 0.012, 0.31, 0.094]);
        glow(new SphereGeometry(0.008, 6, 4), '#ff3020', [side * 0.018, 0.345, 0.088]);
    }
}

function addIce(stage: Stage): void {
    alternate(stage, 0.28, (along, side, i) =>
        addDrip(
            stage.place(along, side * (0.08 + 0.14 * noise(i, 3)), 0.5),
            '#d8f0fa',
            0.05 + 0.1 * noise(i, 1),
            0.018,
        ),
    );
}

export const ROOMS_OF_THE_MATTERHORN = {
    // The long climb in the dark, with the blizzard's blue light ahead
    frost: {
        ambient: '#16202e',
        build(stage) {
            addCave(stage, { half: 0.34, high: 0.52 }, grain('#7f95ab', '#5a6f86'));
            addIce(stage);
            alternate(stage, 1.9, (along, side) => {
                stage.lamp(along, side * 0.2, 0.4, { colour: '#6fb4ff', reach: 1.1, power: 0.7 });
            });
        },
    },
    // Crystals all the way, packed close
    glacier: {
        ambient: '#2a2450',
        build(stage) {
            addCave(stage, { half: 0.34, high: 0.52 }, grain('#b9c4f0', '#8f8ad0'));
            addIce(stage);
            alternate(stage, 0.42, (along, side, i) => addCrystals(stage, along, side, i));
        },
    },
    ice: {
        ambient: '#1e2c40',
        build(stage) {
            addCave(stage, { half: 0.34, high: 0.52 }, grain('#cfe6f2', '#9cc0d8'));
            addIce(stage);
            alternate(stage, 0.75, (along, side, i) => addCrystals(stage, along, side, i));
            if (stage.length < 3) return;
            const along = stage.length * 0.55;
            addSnowman(stage.place(along, -0.29, -0.05), stage.glow(along, -0.29, -0.05));
            stage.lamp(along, -0.1, 0.3, { colour: '#ff6a50', reach: 0.9, power: 1.2 });
        },
    },
} as const satisfies Record<string, Dress>;
