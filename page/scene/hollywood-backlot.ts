import { BoxGeometry, ConeGeometry, CylinderGeometry } from 'three';

import type { Flat } from '../map/types';
import { WALL } from './architecture';
import { addBox, rectangle } from './boxes';
import { addBlockHouse, flatOf, type Block } from './flat-roofs';
import { circle } from './outline';
import { around, type Pieces, type Put } from './pieces';
import { addKerb, addRoofPlan, type RoofPlan } from './roof-units';
import { addSail, sailPosts, sailRoof, type Sail } from './sails';
import { slopes, wedge } from './shapes';
import { addTimber } from './timber';
import { addUmbrella } from './umbrellas';

const [TAN, WHITE, RED] = ['#c8b292', '#dcdad3', '#c23b40'];

const BLOCKS: readonly Block[] = [
    // The soundstage under a gable
    {
        outline: rectangle([9.7, 12.78], [4.62, 9.4]),
        high: 1.06,
        wall: TAN,
        roof: TAN,
        windows: WALL.ribs,
    },
    // The ride's hall behind the painted wall
    {
        outline: [
            [14.62, 4.5],
            [20.03, 4.48],
            [20.2, 7.64],
            [17.5, 7.69],
            [17.09, 8.2],
            [17.08, 9.04],
            [14.71, 9.04],
            [14.7, 8.37],
            [13.5, 8.36],
            [13.48, 6.93],
            [14.63, 6.94],
        ],
        high: 0.9,
        wall: '#d8c3a0',
        roof: WHITE,
        rim: '#b98a6a',
    },
    // The white soundstage by the lounge
    {
        outline: [
            [20.36, 9.52],
            [21.7, 9.21],
            [21.53, 8.42],
            [23.99, 7.88],
            [24.83, 11.69],
            [21.16, 12.49],
        ],
        high: 1.2,
        wall: '#e4d3b4',
        roof: '#e4e2da',
        rim: '#b98a6a',
    },
    // A wooden shop on the green, and the red stand by the lounge
    {
        outline: [
            [12.49, 12.44],
            [11.98, 12.13],
            [12.5, 11.14],
            [13.09, 11.4],
        ],
        high: 0.34,
        wall: '#8a5a3c',
        roof: '#6d4a34',
        windows: WALL.planks,
    },
    {
        outline: [
            [19.1, 12.5],
            [18.61, 12.62],
            [18.66, 12.85],
            [19.15, 12.74],
        ],
        high: 0.28,
        wall: RED,
        roof: '#efeae0',
    },
];

const RIDE_MACHINES: RoofPlan = {
    high: 0.9,
    units: {
        patch: [
            [16.45, 5.7, 0.36, 1.2, 0.14],
            [17.25, 5.6, 0.3, 1.2, 0.18],
            [19.55, 5.55, 0.5, 1.2, 0.14],
        ],
        plant: [[16.9, 6.78, 1.4, 0.24, 0.12]],
    },
};
const LOUNGE_MACHINES: RoofPlan = {
    high: 1.2,
    turn: 0.217,
    units: { white: [[23.75, 10.05, 0.26, 1.5, 0.16]] },
};

const STAGE_FOOT = [
    [
        [9.69, 12.79],
        [9.38, 9.415],
    ],
    [
        [12.76, 12.795],
        [4.62, 9.4],
    ],
] as const;

const STAGE_ROOF: Sail = {
    colour: '#f6f7f7',
    rim: [
        [14.13, 0.52, 13.41],
        [14.53, 0.6, 13.01],
        [15.1, 0.66, 12.64],
        [15.72, 0.6, 13.16],
        [15.73, 0.54, 13.77],
        [15.31, 0.5, 14.19],
        [14.93, 0.48, 14.34],
    ],
    top: [15, 0.78, 13.45],
    posts: [0, 2, 3, 6],
};
const SHADE: Sail = {
    colour: '#a9c3dc',
    rim: [
        [15.74, 0.44, 13.55],
        [16.02, 0.5, 13.72],
        [15.6, 0.5, 14.36],
        [15.36, 0.44, 14.24],
    ],
    top: [15.68, 0.47, 13.96],
    posts: [1, 2],
};
const AWNING: Sail = {
    colour: '#5b8fd0',
    rim: [
        [19.98, 0.36, 9.64],
        [20.4, 0.42, 9.54],
        [20.58, 0.42, 10.34],
        [20.16, 0.36, 10.44],
    ],
    top: [20.3, 0.4, 9.98],
    posts: [0, 3],
};
const SAILS = [STAGE_ROOF, SHADE, AWNING];
const PLATFORM = rectangle([14.95, 15.5], [13.35, 13.95]);

const LOUNGE = { x: 18.38, z: 10.02, radius: 0.92 } as const;
const LOUNGE_POSTS = [-1.35, -0.7, 0, 0.7, 1.35].map(
    (angle) => [LOUNGE.x + Math.sin(angle) * 0.86, LOUNGE.z + Math.cos(angle) * 0.86] as const,
);

function addLounge(put: Put): void {
    const { x, z, radius } = LOUNGE;
    const half = new CylinderGeometry(radius, radius, 0.06, 18, 1, false, -Math.PI / 2, Math.PI);
    put(half, '#e8e4d8', [x, 0.4, z]);
    addBox(put, '#e8e4d8', [x - radius, x + radius], [0.36, 0.43], [z - 0.05, z + 0.01]);
    for (const angle of [-0.75, 0.75]) {
        const at = [x + Math.sin(angle) * 0.8, 0.44, z + Math.cos(angle) * 0.8] as const;
        addTimber(put, '#d9b45a', [x, 0.44, z], at, 0.05, 0.02);
    }
    addBox(put, '#d9cdb0', [x - 0.28, x + 0.28], [0, 0.5], [z - 0.06, z + 0.34]);
    put(new CylinderGeometry(0.24, 0.26, 0.14, 12), '#e8e4d8', [x, 0.52, z + 0.14]);
    put(new ConeGeometry(0.25, 0.26, 12), '#4fb5b0', [x, 0.72, z + 0.14]);
    for (const [px, pz] of LOUNGE_POSTS) {
        addBox(put, '#d9cdb0', [px - 0.018, px + 0.018], [0, 0.38], [pz - 0.018, pz + 0.018]);
    }
}

const UMBRELLAS = [
    [18.02, 11.6],
    [18.36, 11.52],
    [17.86, 11.94],
    [18.24, 11.94],
    [18.6, 11.84],
    [17.9, 12.24],
    [18.24, 12.28],
    [18.56, 12.2],
] as const;

export const WATER_TOWER = { x: 21.2, z: 8.93, top: 1.72 } as const;

function addWaterTower(put: Put): void {
    const { x, z, top } = WATER_TOWER;
    const [steel, tank] = ['#e6e6e2', '#f4f4f0'];
    around(4, (angle) => {
        const at = (out: number, y: number) =>
            [x + Math.sin(angle + 0.78) * out, y, z + Math.cos(angle + 0.78) * out] as const;
        addTimber(put, steel, at(0.27, 0), at(0.2, 1.18), 0.035);
        const next = (out: number, y: number) =>
            [x + Math.sin(angle + 2.35) * out, y, z + Math.cos(angle + 2.35) * out] as const;
        for (const y of [0.4, 0.8])
            addTimber(put, steel, at(0.247, y), next(0.226, y + 0.36), 0.015);
        addTimber(put, steel, at(0.226, 0.76), next(0.226, 0.76), 0.02);
    });
    put(new CylinderGeometry(0.035, 0.035, 1.2, 6), steel, [x, 0.6, z]);
    put(new CylinderGeometry(0.33, 0.33, 0.03, 14), steel, [x, 1.18, z]);
    put(new CylinderGeometry(0.29, 0.29, 0.34, 16), tank, [x, 1.36, z]);
    // Orange checks all round it
    around(24, (angle) => {
        const column = Math.round((angle / (Math.PI * 2)) * 24);
        const at = (y: number) =>
            [x + Math.sin(angle) * 0.286, y, z + Math.cos(angle) * 0.286] as const;
        for (let row = column % 2; row < 4; row += 2)
            put(
                new BoxGeometry(0.076, 0.078, 0.02),
                '#e06a30',
                at(1.243 + row * 0.078),
                (check) => {
                    check.rotation.y = angle;
                },
            );
    });
    put(new ConeGeometry(0.32, 0.2, 16), '#fbfbf8', [x, 1.62, z]);
    put(new CylinderGeometry(0.02, 0.02, 0.04, 6), steel, [x, top + 0.02, z]);
}

export function addHollywoodBacklot(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const block of BLOCKS) addBlockHouse(put, block);
    put(wedge(3.16, 0.24, 4.8), '#cdb99a', [11.24, 1.06, 7.01]);
    // The soundstage's blue foot, under a thin red line
    for (const [across, along] of STAGE_FOOT) {
        addBox(put, '#1f5fc0', across, [0, 0.25], along);
        addBox(put, RED, across, [0.25, 0.275], along);
    }
    // A sign over the shop's door, and the roofs of the shop
    put(slopes(0.62, 0.14, 0.92, 0.4), '#5c4032', [12.53, 0.405, 11.79], (roof) => {
        roof.rotation.y = -0.48;
    });
    addBox(put, RED, [12.34, 12.6], [0.3, 0.42], [12.2, 12.28]);
    addKerb(put, '#d5cfc0', [15.55, 18.35], [0.89, 1.07], [4.86, 7.1], 0.08);
    addRoofPlan(put, RIDE_MACHINES);
    addRoofPlan(put, LOUNGE_MACHINES);
    addBox(put, '#c9c6bc', [21.1, 21.9], [1.19, 1.3], [10, 10.24]);
    for (const sail of SAILS) addSail(put, sail);
    addBlockHouse(put, { outline: PLATFORM, high: 0.09, wall: '#6d5f58', roof: '#8a786c' });
    addLounge(put);
    for (const [x, z] of UMBRELLAS) addUmbrella(put, x, z, RED, 0.15);
    addWaterTower(put);
}

export const backlotFootprints = (): readonly Flat[] => [
    ...BLOCKS.map(({ outline }) => flatOf(outline)),
    ...STAGE_FOOT.map(([x, z]) => flatOf(rectangle(x, z))),
    ...SAILS.flatMap(sailPosts),
    flatOf(PLATFORM),
    flatOf(rectangle([18.1, 18.66], [9.96, 10.38])),
    ...LOUNGE_POSTS.map(([x, z]) => circle(x, z, 0.03)),
    ...UMBRELLAS.map(([x, z]) => circle(x, z, 0.09)),
    circle(WATER_TOWER.x, WATER_TOWER.z, 0.31),
];
export const backlotRoofs = (): readonly Flat[] => [
    ...SAILS.map(sailRoof),
    flatOf(rectangle([17.44, 19.32], [9.94, 10.96])),
    ...UMBRELLAS.map(([x, z]) => circle(x, z, 0.16)),
];
