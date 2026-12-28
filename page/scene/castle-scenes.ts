import { Color, MathUtils } from 'three';

import type { CastleNight, CastleStyle } from './castle-show';

export const PATTERNS = ['patches', 'windows', 'waves', 'flames', 'stars', 'panels'] as const;
export type CastlePattern = (typeof PATTERNS)[number];

export interface CastleScene {
    // Seconds from the start of the show.
    readonly from: number;
    readonly colours: readonly [main: string, second: string, bright: string];
    readonly pattern: CastlePattern;
    readonly beams?: string;
    // The ball beside the castle: a grinning face or a harvest moon.
    readonly ball?: 'face' | 'moon';
    readonly flyer?: true;
}

// The order comes from accounts of each show, and the minutes within it are estimates.
export const CASTLE_SCENES: Readonly<Record<CastleStyle, readonly CastleScene[]>> = {
    screams: [
        {
            from: 0,
            colours: ['#5a22c8', '#c0209a', '#2a4cd0'],
            pattern: 'patches',
            beams: '#5aa8ff',
            ball: 'face',
            flyer: true,
        },
        {
            from: 120,
            colours: ['#3a1a6a', '#5cff4a', '#c0209a'],
            pattern: 'windows',
            beams: '#5aa8ff',
            ball: 'moon',
        },
        {
            from: 180,
            colours: ['#c0209a', '#ff3a1a', '#ff9a2a'],
            pattern: 'patches',
            beams: '#ff8a3a',
            ball: 'face',
        },
        { from: 240, colours: ['#2a1a8a', '#8a3ae0', '#2ae0c8'], pattern: 'waves', ball: 'moon' },
        {
            from: 330,
            colours: ['#2a6a1a', '#5cff4a', '#ff3a1a'],
            pattern: 'windows',
            beams: '#7dff5a',
            ball: 'face',
        },
        {
            from: 420,
            colours: ['#3a1080', '#37e04a', '#b04aff'],
            pattern: 'flames',
            beams: '#7a4aff',
            ball: 'moon',
        },
        {
            from: 510,
            colours: ['#c0209a', '#ff3a1a', '#ffc24a'],
            pattern: 'patches',
            beams: '#5aa8ff',
            ball: 'face',
            flyer: true,
        },
    ],
    dreams: [
        {
            from: 0,
            colours: ['#241a6e', '#6a3fd0', '#9fd8ff'],
            pattern: 'stars',
            beams: '#6fa8ff',
            flyer: true,
        },
        { from: 140, colours: ['#3a2a8a', '#ffb02e', '#ff5f6d'], pattern: 'panels' },
        { from: 270, colours: ['#1a5a3a', '#ff9a2a', '#5cff8a'], pattern: 'patches' },
        {
            from: 390,
            colours: ['#2a1a6a', '#37d0a8', '#b98cff'],
            pattern: 'windows',
            beams: '#7dffd8',
        },
        { from: 520, colours: ['#5a2a1a', '#ff8a3d', '#ffd257'], pattern: 'waves' },
        { from: 630, colours: ['#2a3aa8', '#ff5fd0', '#9fd8ff'], pattern: 'stars' },
        {
            from: 740,
            colours: ['#0a2a7a', '#35e0ff', '#5cff8a'],
            pattern: 'panels',
            beams: '#5cff8a',
        },
        {
            from: 850,
            colours: ['#6a3fd0', '#ffd257', '#ffffff'],
            pattern: 'stars',
            beams: '#ffe0a0',
            flyer: true,
        },
    ],
    holiday: [
        { from: 0, colours: ['#1a3aa8', '#6fc3ff', '#ffffff'], pattern: 'stars' },
        { from: 240, colours: ['#8a1a2a', '#2fae5a', '#ffd257'], pattern: 'panels' },
        { from: 480, colours: ['#2a5ad0', '#9fe0ff', '#ffffff'], pattern: 'waves' },
        { from: 720, colours: ['#3a6ae0', '#ffffff', '#ffd257'], pattern: 'stars' },
    ],
};

export interface CastleLook {
    readonly scene: CastleScene;
    readonly before: CastleScene;
    // How far the picture has changed from the scene before to this one.
    readonly change: number;
    // The light fades up at the start and away at the end.
    readonly strength: number;
}

const [CHANGES, FADES] = [4, 6];
export function castleLook({ style, seconds, lasts }: CastleNight): CastleLook {
    const scenes = CASTLE_SCENES[style];
    const index = Math.max(
        scenes.findLastIndex(({ from }) => from <= seconds),
        0,
    );
    const [scene, before] = [scenes[index], scenes[Math.max(index - 1, 0)]];
    if (!scene || !before) throw new Error(`There are no scenes for ${style}`);
    return {
        scene,
        before,
        change: MathUtils.clamp((seconds - scene.from) / CHANGES, 0, 1),
        strength: MathUtils.clamp(Math.min(seconds, lasts - seconds) / FADES, 0, 1),
    };
}

const [FROM, TO] = [new Color(), new Color()];
export const blend = (from: string, to: string, change: number, into: Color): Color =>
    into.lerpColors(FROM.set(from), TO.set(to), change);
