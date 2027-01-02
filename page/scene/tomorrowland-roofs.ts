import { BoxGeometry, CylinderGeometry } from 'three';

import { addBlockHouse } from './flat-roofs';
import type { Pieces, Put } from './pieces';
import { addRoofPlan, type RoofPlan } from './roof-units';
import { slopes } from './shapes';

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
    // The Star Trader's two roofs, one a step above the other
    {
        on: 0.75,
        colour: WHITE,
        rim: SEAM,
        outline: [
            [14.28, -31.1],
            [14.68, -31.66],
            [16.18, -30],
            [15.42, -29.35],
            [15.1, -29.58],
            [14.55, -29.52],
            [14.15, -30.4],
        ],
    },
    {
        on: 1.5,
        colour: WHITE,
        rim: SEAM,
        outline: [
            [13.35, -30.1],
            [14.2, -29.32],
            [15.05, -29.42],
            [15.3, -29.15],
            [15.2, -28.12],
            [14.75, -27.9],
            [14.45, -28.42],
            [13.9, -28.5],
            [13.5, -28.12],
            [12.55, -28.42],
        ],
    },
];

// The low white dome over the ride, a little north of the middle of Buzz Lightyear's roof.
function addBuzzDome(pieces: Pieces): void {
    const put = pieces.group(12.15, -37.1, 1, { base: 1.25 });
    put(new CylinderGeometry(1.53, 1.56, 0.1, 40), SEAM, [0, 0.05, 0]);
    put(new CylinderGeometry(0.02, 1.52, 0.26, 24), '#f4f4f0', [0, 0.23, 0]);
}

// The long ribbed skylight on the Star Trader's southern roof.
function addSkylight(pieces: Pieces): void {
    const put = pieces.group(12.6, -26.7, 1, { base: 1.1, turn: -0.71 });
    put(slopes(0.52, 0.12, 1.7, 0.3), '#c3d3d6', [0, 0.06, 0]);
    for (const z of [-0.6, -0.3, 0, 0.3, 0.6])
        put(new BoxGeometry(0.2, 0.02, 0.025), WHITE, [0, 0.122, z]);
}

const MACHINES: readonly RoofPlan[] = [
    {
        high: 1.25,
        turn: 0.75,
        units: {
            tan: [[14.15, -36.35, 0.9, 0.26, 0.09]],
            white: [[14.95, -35.75, 0.95, 0.3, 0.12]],
            plant: [
                [14, -38.1, 0.5, 0.14, 0.09],
                [14.55, -37.7, 0.5, 0.14, 0.09],
                [13.75, -37.75, 0.3, 0.1, 0.07],
                [15.2, -36.95, 0.5, 0.14, 0.08],
                [14.3, -38.4, 0.36, 0.2, 0.1],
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
            dark: [
                [11.6, -35.3, 0.7, 0.04, 0.05],
                [9.6, -36.6, 0.14, 0.3, 0.07],
            ],
        },
    },
    {
        high: 1.5 + LIFT,
        turn: 1.1,
        units: {
            dark: [[10.35, -26.95, 0.55, 0.5, 0.1]],
            tan: [
                [11.95, -30.2, 0.08, 0.08, 0.16],
                [12.25, -29.75, 0.08, 0.08, 0.16],
            ],
            white: [[11.9, -28.95, 0.16, 0.12, 0.07]],
            patch: [
                [12.4, -30.35, 0.2, 0.16, 0.06],
                [12.6, -29.7, 0.2, 0.16, 0.06],
            ],
        },
    },
    {
        high: 1.33,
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
        high: 1.1,
        units: {
            plant: [[20.35, -24.35, 0.45, 0.25, 0.08]],
            sage: [
                [19.55, -24.3, 0.05, 1.6, 0.04],
                [19.75, -23.2, 0.05, 0.9, 0.04],
            ],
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

// Alien Pizza Planet, whose curved front stands behind the PeopleMover's track.
const PIZZA: readonly Spot[] = [
    [22.4, -28.4],
    [23, -28.4],
    [23.1, -27.8],
    [21.5, -24.9],
    [20.6, -25.5],
    [20.3, -25.3],
    [19.4, -25.8],
    [19.4, -26.4],
    [18.95, -26.65],
    [18.98, -27.15],
    [19.25, -27.6],
    [20.1, -28.65],
    [20.5, -29],
    [20.8, -29.2],
];

function addPizzaHall(put: Put): void {
    addBlockHouse(put, { outline: PIZZA, high: 1.25, wall: '#eceae3', roof: WHITE, rim: SEAM });
    // The higher part of the roof steps up along a line across the building
    addBlockHouse(put, {
        outline: [
            [21.4, -28.75],
            [22.4, -28.3],
            [22.95, -27.8],
            [21.45, -25.1],
            [20.65, -25.65],
            [20.05, -26.4],
        ],
        from: 1.25,
        high: 1.33,
        wall: SEAM,
        roof: WHITE,
        rim: SEAM,
    });
}

export function addTomorrowlandRoofs(pieces: Pieces): void {
    addSkylight(pieces);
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
    addPizzaHall(put);
}
