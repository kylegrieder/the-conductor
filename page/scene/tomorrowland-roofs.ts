import { BoxGeometry, CylinderGeometry, TorusGeometry } from 'three';

import { addBlockHouse } from './flat-roofs';
import type { Pieces, Put } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';

type Spot = readonly [x: number, z: number];

const [WHITE, SEAM, GREY] = ['#efefea', '#c9cbc8', '#a7aca6'];
const LIFT = 0.015;

interface Coat {
    // How high the drawn building under it is.
    readonly on: number;
    readonly colour: string;
    readonly rim?: string;
    readonly outline: readonly Spot[];
}

// The colours of the flat roofs, and the steps between them, as the aerial photograph shows them.
const COATS: readonly Coat[] = [
    // Star Tours' long grey hall, over its white wings
    {
        on: 1.5,
        colour: GREY,
        rim: SEAM,
        outline: [
            [9.55, -26.1],
            [10.9, -25.55],
            [11.1, -26.3],
            [12.25, -28.6],
            [13.2, -30.35],
            [12.6, -30.8],
            [12, -30.85],
            [11.35, -30.65],
            [11.05, -30.35],
        ],
    },
    {
        on: 1.25,
        colour: WHITE,
        outline: [
            [7.85, -31.1],
            [8.95, -31.65],
            [9.65, -32.55],
            [10.45, -31.6],
            [10.9, -30.45],
            [9.75, -27.7],
            [9.75, -29],
        ],
    },
    // Buzz Lightyear's western wing
    {
        on: 1.25,
        colour: WHITE,
        outline: [
            [8.05, -35.45],
            [9.95, -37.55],
            [9.95, -38.85],
            [13.2, -38.85],
            [13.6, -34.85],
            [12.4, -34.45],
            [11.1, -34.55],
            [10.3, -35.1],
            [9.55, -34.35],
            [8.8, -34.95],
        ],
    },
    // Alien Pizza Planet, with its higher eastern half
    {
        on: 1.25,
        colour: WHITE,
        rim: SEAM,
        outline: [
            [18.9, -27.35],
            [19, -28.4],
            [20.7, -29],
            [21, -28.8],
            [19.7, -26.4],
            [19, -26.8],
        ],
    },
];

// Space Mountain's blue courtyard deck, which its queue looks down on.
const COURT = { x: 16.1, z: -26.15, y: 0.633 } as const;
const STAGE: readonly Spot[] = [
    [14.7, -25.85],
    [14.35, -25.1],
    [16.55, -24.1],
    [16.9, -24.85],
];
const RAYS = [
    [-1.45, 0.75],
    [-1.05, 0.95],
    [-0.6, 1.05],
    [-0.15, 1.15],
    [0.35, 1.1],
    [0.8, 0.95],
    [1.25, 0.95],
    [1.7, 0.9],
] as const;

function addCourtyard(put: Put): void {
    const { x, z, y } = COURT;
    for (const [angle, long] of RAYS) {
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        const away = 0.38 + long / 2;
        put(
            new BoxGeometry(0.09, 0.014, long),
            '#c3d6ea',
            [x - sin * away, y, z - cos * away * 0.8],
            (ray) => {
                ray.rotation.y = angle;
            },
        );
    }
    put(new TorusGeometry(0.28, 0.025, 4, 24).rotateX(Math.PI / 2), WHITE, [x, y, z]);
    addBlockHouse(put, {
        outline: STAGE,
        high: y + 0.14,
        wall: '#8d8a80',
        roof: '#dcd8c8',
    });
}

// The low white dome over the ride, a little north of the middle of Buzz Lightyear's roof.
function addBuzzDome(pieces: Pieces): void {
    const put = pieces.group(12.15, -37.1, 1, { base: 1.25 });
    put(new CylinderGeometry(1.53, 1.56, 0.1, 40), SEAM, [0, 0.05, 0]);
    put(new CylinderGeometry(0.02, 1.52, 0.26, 24), '#f4f4f0', [0, 0.23, 0]);
}

const MACHINES: readonly RoofPlan[] = [
    {
        high: 1.25,
        turn: 0.75,
        units: {
            tan: [[14.15, -36.35, 0.9, 0.26, 0.09]],
            white: [[14.95, -35.75, 0.95, 0.3, 0.12]],
            plant: [
                [14.3, -38, 0.36, 0.2, 0.1],
                [12.35, -31.75, 0.45, 0.35, 0.08],
                [15, -37.35, 0.3, 0.2, 0.1],
            ],
        },
    },
    {
        high: 1.25 + LIFT,
        turn: 0.3,
        units: {
            plant: [[13.1, -35.2, 0.6, 0.3, 0.08]],
            dark: [[11.6, -35.3, 0.7, 0.04, 0.05]],
        },
    },
    {
        high: 1.5 + LIFT,
        turn: 1.1,
        units: {
            dark: [[10.35, -26.95, 0.55, 0.5, 0.1]],
            patch: [
                [12.4, -30.35, 0.2, 0.16, 0.06],
                [12.6, -29.7, 0.2, 0.16, 0.06],
            ],
        },
    },
    {
        high: 1.25,
        turn: 1.03,
        units: {
            dark: [
                [21.75, -27.85, 0.8, 0.12, 0.06],
                [21.4, -27.1, 0.3, 0.12, 0.05],
            ],
            plant: [[21.1, -26.1, 0.3, 0.3, 0.06]],
        },
    },
    // Space Mountain's eastern wing
    {
        high: 0.975,
        units: {
            plant: [
                [18.4, -20.7, 0.3, 0.3, 0.07],
                [20.35, -24.35, 0.45, 0.25, 0.08],
            ],
            sage: [
                [18.3, -24.2, 0.05, 2.6, 0.04],
                [18.6, -21.75, 0.05, 1.1, 0.04],
                [19.75, -23.2, 0.05, 0.9, 0.04],
            ],
            patch: [[17.5, -21.6, 0.3, 0.25, 0.05]],
        },
    },
    // The Grand Canyon Diorama, with a hatched walk along its eastern edge
    {
        high: 1,
        turn: 1.04,
        units: {
            dark: [
                [23.8, -25.6, 0.5, 0.05, 0.05],
                [22.1, -22.9, 0.4, 0.05, 0.05],
            ],
            plant: [
                [23.75, -25.9, 0.3, 0.2, 0.08],
                [22.3, -23.1, 0.3, 0.25, 0.08],
                [25.9, -28.4, 0.18, 0.18, 0.06],
            ],
        },
    },
];

export function addTomorrowlandRoofs(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const { on, colour, rim, outline } of COATS) {
        const [from, high] = [on - LIFT, on + LIFT];
        addBlockHouse(put, {
            outline,
            from,
            high,
            wall: colour,
            roof: colour,
            ...(rim && { rim }),
        });
    }
    MACHINES.forEach((plan) => addRoofPlan(put, plan));
    addBuzzDome(pieces);
    addCourtyard(put);
}
