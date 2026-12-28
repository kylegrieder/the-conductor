import { Color } from 'three';

// A few ways for a row of fountains to move, from left to right as the audience sees it.
export type Pattern = 'wall' | 'wave' | 'chase' | 'middle' | 'pulse' | 'sides';
export type Picture = 'snow' | 'heart' | 'star' | 'swirl';
type Row = readonly [pattern: Pattern, height: number];

export interface Scene {
    // Seconds from the start of the show.
    readonly from: number;
    readonly colours: readonly [string, string, string];
    readonly grid: Row;
    readonly chaser: Row;
    readonly whip?: Row;
    readonly geyser?: Row;
    // How the whips lean: crossed over one another, or swaying together.
    readonly lean?: 'cross' | 'sway';
    readonly mist?: Picture;
    readonly laser?: boolean;
    // Bursts of fire, or a wall of it that stands on the water.
    readonly flame?: boolean | 'wall';
}

export const DARK = ['#16222b', '#16222b', '#16222b'] as const;

// The holiday show as filmed in 2026, with times read from stills half a minute apart.
export const SEASON_OF_LIGHT: readonly Scene[] = [
    {
        from: 0,
        colours: ['#19e36b', '#1fa8ff', '#ff3b7a'],
        grid: ['wave', 0.8],
        chaser: ['wall', 0.8],
        whip: ['wave', 0.7],
        lean: 'cross',
    },
    {
        from: 75,
        colours: ['#ff4b1f', '#ff8a3d', '#ffd27a'],
        grid: ['wall', 1],
        chaser: ['wall', 1],
        whip: ['wall', 0.8],
        geyser: ['middle', 0.8],
        laser: true,
    },
    {
        from: 140,
        colours: ['#d83bd0', '#3d6bff', '#35e0c8'],
        grid: ['pulse', 0.5],
        chaser: ['chase', 0.8],
        mist: 'star',
        laser: true,
    },
    {
        from: 240,
        colours: ['#2f7bff', '#e9f2ff', '#ff5fd0'],
        grid: ['wave', 0.4],
        chaser: ['middle', 0.6],
        mist: 'heart',
    },
    {
        from: 330,
        colours: ['#5a6bff', '#b65cff', '#ffffff'],
        grid: ['wave', 0.4],
        chaser: ['pulse', 0.5],
        whip: ['wave', 0.7],
        lean: 'cross',
        mist: 'snow',
    },
    {
        from: 565,
        colours: ['#ffd21f', '#3ce06a', '#e0248f'],
        grid: ['chase', 0.8],
        chaser: ['wave', 0.8],
        whip: ['wall', 0.8],
        lean: 'sway',
        mist: 'swirl',
    },
    {
        from: 670,
        colours: ['#e3173e', '#6a2bff', '#2ee6e6'],
        grid: ['sides', 1],
        chaser: ['sides', 1],
        geyser: ['sides', 0.6],
        mist: 'swirl',
        laser: true,
    },
    {
        from: 800,
        colours: ['#ff2e9a', '#22d3ff', '#8a3dff'],
        grid: ['pulse', 0.9],
        chaser: ['chase', 1],
        whip: ['chase', 1],
        lean: 'cross',
    },
    {
        from: 960,
        colours: ['#0b2a8f', '#1f6fe5', '#9cc7ff'],
        grid: ['middle', 0.5],
        chaser: ['wall', 0.3],
        mist: 'snow',
    },
    {
        from: 1125,
        colours: ['#ff5a14', '#ffb11f', '#ffffff'],
        grid: ['wave', 0.6],
        chaser: ['middle', 0.8],
        whip: ['wave', 0.8],
        geyser: ['middle', 1],
        lean: 'cross',
        laser: true,
    },
    {
        from: 1195,
        colours: ['#ff6fa8', '#ffc93c', '#ff6fa8'],
        grid: ['wall', 1],
        chaser: ['pulse', 1],
        whip: ['wall', 0.8],
        lean: 'sway',
    },
    {
        from: 1250,
        colours: ['#ffe9c4', '#e03bd8', '#ff5b2e'],
        grid: ['wall', 1],
        chaser: ['wall', 1],
        whip: ['wall', 1],
        geyser: ['wall', 1],
        lean: 'cross',
        laser: true,
    },
    { from: 1285, colours: DARK, grid: ['wall', 0], chaser: ['wall', 0] },
];

// The first show, which returns in February 2027 and stands in for any that is not the holidays'.
export const ORIGINAL: readonly Scene[] = [
    {
        from: 0,
        colours: ['#ffffff', '#ffe9c4', '#ffd27a'],
        grid: ['chase', 0.8],
        chaser: ['wall', 0.7],
        laser: true,
    },
    {
        from: 90,
        colours: ['#ff5fb0', '#2f7bff', '#35e0c8'],
        grid: ['wave', 0.6],
        chaser: ['middle', 0.9],
        whip: ['wave', 0.7],
        lean: 'sway',
        mist: 'star',
    },
    {
        from: 270,
        colours: ['#0b4aa8', '#1f8fe5', '#2ee6e6'],
        grid: ['wave', 0.4],
        chaser: ['wave', 0.5],
        mist: 'swirl',
    },
    {
        from: 420,
        colours: ['#8a3dff', '#5a6bff', '#ffd27a'],
        grid: ['pulse', 0.5],
        chaser: ['chase', 0.7],
        mist: 'star',
    },
    {
        from: 570,
        colours: ['#b65cff', '#ff5fd0', '#ffb11f'],
        grid: ['chase', 0.8],
        chaser: ['wave', 0.9],
        whip: ['wall', 0.9],
        lean: 'cross',
        mist: 'swirl',
    },
    {
        from: 915,
        colours: ['#1f6fe5', '#9cc7ff', '#e9f2ff'],
        grid: ['chase', 1],
        chaser: ['sides', 1],
        geyser: ['chase', 0.8],
    },
    {
        from: 1050,
        colours: ['#ff2a12', '#ff6a1f', '#ffb11f'],
        grid: ['wall', 0.9],
        chaser: ['pulse', 0.9],
        whip: ['chase', 0.8],
        lean: 'cross',
        flame: true,
    },
    {
        from: 1180,
        colours: ['#ffb11f', '#ffd27a', '#1f6fe5'],
        grid: ['middle', 0.7],
        chaser: ['wall', 0.4],
        mist: 'heart',
    },
    {
        from: 1300,
        colours: ['#ff5b2e', '#e03bd8', '#5a6bff'],
        grid: ['wall', 1],
        chaser: ['wall', 1],
        whip: ['wall', 1],
        geyser: ['wall', 1],
        lean: 'cross',
        laser: true,
        flame: true,
    },
    { from: 1460, colours: DARK, grid: ['wall', 0], chaser: ['wall', 0] },
];

const { PI, abs, cos, exp, floor, max, min, sin } = Math;
export const ease = (from: number, to: number, at: number): number => {
    const share = min(max((at - from) / (to - from), 0), 1);
    return share * share * (3 - 2 * share);
};

// How high a fountain plays, from 0 to 1, by how far along its row it is (-1 to 1).
export function playing(pattern: Pattern, along: number, seconds: number): number {
    switch (pattern) {
        case 'wall':
            return 0.88 + 0.12 * sin(seconds * 1.7 + along * 9);
        case 'wave':
            return 0.3 + 0.7 * (0.5 + 0.5 * sin(along * 6 - seconds * 1.5));
        case 'chase':
            return 0.12 + 0.88 * (0.5 + 0.5 * cos(along * 8 - seconds * 2.6)) ** 3;
        case 'middle':
            return 0.1 + 0.9 * exp(-along * along * 12) * (0.85 + 0.15 * sin(seconds * 1.1));
        case 'pulse':
            return 0.25 + 0.75 * (0.5 + 0.5 * sin(seconds * 1.8 + (floor(along * 3 + 9) % 2) * PI));
        case 'sides':
            return 0.12 + 0.88 * ease(0.4, 0.8, abs(along)) * (0.85 + 0.15 * sin(seconds * 2));
    }
}

const CHANGES_OVER = 3;
export interface Moment<S extends Scene = Scene> {
    readonly scene: S;
    readonly before: S | undefined;
    // How far the change from the scene before has come.
    readonly mix: number;
}
export function momentOf<S extends Scene>(
    scenes: readonly S[],
    seconds: number,
    changesOver = CHANGES_OVER,
): Moment<S> | undefined {
    const now = scenes.findLastIndex(({ from }) => seconds >= from);
    const scene = scenes[now];
    if (!scene) return undefined;
    return { scene, before: scenes[now - 1], mix: ease(0, changesOver, seconds - scene.from) };
}

export interface Look {
    readonly colours: readonly [Color, Color, Color];
    // What the lit water throws back from the bay.
    readonly glow: Color;
    readonly picture: Picture;
    readonly mist: number;
}

// Pictures change by fading one out and then the other in, because only one can be drawn at once.
function mistOf({ scene, before, mix }: Moment): Pick<Look, 'picture' | 'mist'> {
    const [now, then] = [scene.mist, before?.mist];
    if (now && now === then) return { picture: now, mist: 1 };
    if (mix < 0.5) return { picture: then ?? 'swirl', mist: then ? 1 - mix * 2 : 0 };
    return { picture: now ?? 'swirl', mist: now ? mix * 2 - 1 : 0 };
}

// Everything but the fountains, blended from one scene to the next and up from darkness.
export function lookAt(moment: Moment): Look {
    const { scene, before, mix } = moment;
    const blend = (i: 0 | 1 | 2) =>
        new Color(before?.colours[i] ?? '#000000').lerp(new Color(scene.colours[i]), mix);
    const colours = [blend(0), blend(1), blend(2)] as const;
    const glow = colours[0].clone().lerp(colours[1], 0.5).multiplyScalar(0.5);
    return { colours, glow, ...mistOf(moment) };
}
