import type { CastlePattern } from './castle-scenes';
import type { Scene } from './world-of-color-scenes';

export const SCREENS = [
    'none',
    'stars',
    'flowers',
    'eye',
    'elephants',
    'swirl',
    'fish',
    'storm',
    'clouds',
    'mirror',
    'glare',
] as const;
export type Screen = (typeof SCREENS)[number];

export interface RiverScene extends Scene {
    // The picture on the three screens of mist.
    readonly screen: Screen;
    // How the mill and the island behind the stage are lit.
    readonly pattern: CastlePattern;
    readonly lit: number;
    // How long after its start it is at its best, for a page that keeps each scene still.
    readonly best?: number;
}

type Rows = Partial<Pick<Scene, 'whip' | 'geyser' | 'lean' | 'laser' | 'flame'>>;
const scene = (
    from: number,
    colours: Scene['colours'],
    screen: Screen,
    [pattern, lit]: readonly [CastlePattern, number],
    grid: Scene['grid'],
    rows: Rows = {},
): RiverScene => ({ from, colours, screen, pattern, lit, grid, chaser: ['wall', 0], ...rows });

// The show as filmed in 2025 and 2026, with times read from stills ten seconds apart.
export const FANTASMIC_SCENES: readonly RiverScene[] = [
    scene(0, ['#0a1430', '#2040e0', '#9fd0ff'], 'none', ['patches', 0.25], ['wall', 0]),
    scene(20, ['#2040e0', '#20c8c0', '#e02030'], 'none', ['waves', 0.6], ['wave', 0.7], {
        whip: ['wave', 0.6],
        lean: 'cross',
        laser: true,
    }),
    scene(80, ['#2040e0', '#fff2c0', '#c030c0'], 'none', ['waves', 0.7], ['middle', 0.3]),
    scene(105, ['#2850d0', '#e8c860', '#40c080'], 'stars', ['stars', 0.5], ['wave', 0.5], {
        laser: true,
    }),
    scene(170, ['#4050ff', '#e040c0', '#ff7020'], 'flowers', ['patches', 0.9], ['wall', 0.3], {
        whip: ['wall', 0.5],
        lean: 'cross',
    }),
    scene(205, ['#306020', '#b03018', '#e0a030'], 'eye', ['patches', 0.4], ['wall', 0.1]),
    {
        ...scene(230, ['#5010a0', '#39ff5a', '#ff2fa8'], 'none', ['waves', 0.9], ['wall', 0.2], {
            whip: ['wave', 0.6],
            lean: 'cross',
        }),
        best: 50,
    },
    scene(310, ['#40107a', '#e060d0', '#d8d040'], 'elephants', ['windows', 0.6], ['wall', 0.1], {
        laser: true,
    }),
    scene(350, ['#3060ff', '#e0408a', '#80c0ff'], 'swirl', ['patches', 0.3], ['wall', 0.1]),
    scene(370, ['#2030c0', '#d02020', '#ff80c0'], 'stars', ['waves', 0.6], ['wave', 0.4], {
        whip: ['wall', 0.6],
        lean: 'cross',
    }),
    scene(440, ['#1850c0', '#20c0b0', '#f08020'], 'fish', ['waves', 0.4], ['wave', 0.4]),
    scene(480, ['#1a3a80', '#6090c0', '#e0f0ff'], 'storm', ['waves', 0.4], ['wave', 0.9], {
        geyser: ['pulse', 0.45],
    }),
    scene(550, ['#1a2050', '#ffb060', '#c8281c'], 'none', ['patches', 0.2], ['wall', 0]),
    scene(700, ['#2030d0', '#8060ff', '#c0c8ff'], 'none', ['stars', 0.5], ['wave', 0.4], {
        whip: ['wave', 0.5],
        lean: 'sway',
    }),
    scene(735, ['#6040a0', '#c070c0', '#e8f0ff'], 'clouds', ['patches', 0.7], ['wall', 0]),
    {
        ...scene(790, ['#30207a', '#d040a0', '#20c0d0'], 'none', ['stars', 0.3], ['wave', 0.25]),
        best: 75,
    },
    scene(920, ['#2020a0', '#b8d840', '#c08030'], 'mirror', ['patches', 0.6], ['wall', 0.12]),
    scene(1020, ['#1a5a20', '#e0c040', '#9040d0'], 'glare', ['flames', 0.8], ['wave', 0.4], {
        whip: ['sides', 0.6],
        lean: 'sway',
        laser: true,
    }),
    scene(1120, ['#20a040', '#5020a0', '#60ff60'], 'none', ['flames', 1], ['wall', 0]),
    scene(1165, ['#a03010', '#ff8a18', '#20a040'], 'none', ['flames', 1], ['wall', 0], {
        flame: 'wall',
    }),
    scene(1200, ['#4080ff', '#e8f8ff', '#60ff60'], 'stars', ['waves', 0.9], ['wall', 1], {
        geyser: ['middle', 0.5],
        laser: true,
    }),
    scene(1260, ['#3050ff', '#30c040', '#e03030'], 'none', ['stars', 0.6], ['wave', 0.5], {
        whip: ['chase', 0.5],
        lean: 'sway',
    }),
    {
        ...scene(1395, ['#101a80', '#60ff90', '#ffd257'], 'none', ['waves', 0.9], ['wall', 0.7], {
            whip: ['wall', 0.6],
            lean: 'cross',
            laser: true,
        }),
        best: 62,
    },
    scene(1465, ['#0a1010', '#0a1010', '#0a1010'], 'none', ['patches', 0], ['wall', 0]),
];

export interface Spray {
    readonly from: number;
    readonly to: number;
    readonly at: readonly [x: number, y: number, z: number];
    readonly colour: string;
    // How far sparks fly, and how wide their fan opens.
    readonly reach: number;
    readonly wide: number;
    // Rockets that burst, instead of a fan that keeps on pouring.
    readonly burst?: true;
}

export const STAGE = { x: -20.15, z: -31.25 } as const;
export const ROOF = { x: -20.32, y: 1.42, z: -32.7 } as const;
const gold = '#ffc060';
export const SPRAYS: readonly Spray[] = [
    { from: 82, to: 105, at: [-20.24, 0.42, -31.2], colour: '#fff2c0', reach: 0.7, wide: 0.3 },
    { from: 82, to: 105, at: [-20.06, 0.42, -31.2], colour: '#fff2c0', reach: 0.7, wide: 0.3 },
    { from: 1120, to: 1165, at: [-20.9, 0.1, -31.4], colour: '#80ff70', reach: 0.6, wide: 0.5 },
    { from: 1120, to: 1165, at: [-19.6, 0.1, -31.4], colour: '#80ff70', reach: 0.6, wide: 0.5 },
    { from: 1398, to: 1465, at: [ROOF.x, 1.45, -32.85], colour: gold, reach: 0.9, wide: 1.1 },
    {
        from: 1440,
        to: 1465,
        at: [-22, 4.2, -36],
        colour: '#ff3040',
        reach: 1.5,
        wide: 1,
        burst: true,
    },
    { from: 1441, to: 1465, at: [-20, 5, -37], colour: gold, reach: 1.7, wide: 1, burst: true },
    {
        from: 1442,
        to: 1465,
        at: [-18.2, 4.4, -36],
        colour: '#60ff80',
        reach: 1.5,
        wide: 1,
        burst: true,
    },
];
