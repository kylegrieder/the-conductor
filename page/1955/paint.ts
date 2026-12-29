import { SRGBColorSpace, type Texture } from 'three';

import type { Flat } from '../map/types';
import { fill, paint, paintLamplight, stroke, type Brush } from '../scene/brush';
import type { Lamplight, Pool } from '../scene/lamplight';
import { PAINTED } from '../scene/materials';
import { grown } from '../scene/outline';
import { between, createRandom } from '../scene/random';
import { paintMainStreet } from '../scene/street-paving';
import type { OldAreaKind, OldPark, OldWayKind } from './old-park';

// The bare earth between the orange trees, which the whole of the land lies on.
export const EARTH = '#93805a';

const AREAS: Readonly<Record<OldAreaKind, string>> = {
    paved: '#b9a998',
    dirt: '#b8925f',
    lawn: '#6d9445',
    scrub: '#8f8a55',
    jungle: '#4d6a34',
    asphalt: '#707174',
    gravel: '#9a875f',
    soil: '#8d6c49',
};
const WAYS: Readonly<Record<OldWayKind, string>> = {
    paved: '#b9a998',
    dirt: '#cba873',
    drive: '#77787a',
};
const BANKS = {
    river: '#9a7d52',
    jungle: '#6a5a38',
    moat: '#5f8a3a',
    canal: '#8a6845',
    lagoon: '#b5b0a4',
    pond: '#c2b7a2',
};

const closed = (outline: Flat): Flat => [...outline, ...outline.slice(0, 2)];

function speckle(brush: Brush, count: number): void {
    const random = createRandom(5);
    const { x, z, width, depth } = PAINTED;
    for (let i = 0; i < count; i++) {
        brush.fillStyle = random() < 0.5 ? '#00000012' : '#ffffff10';
        const size = between(random, 0.05, 0.5);
        const [left, top] = [between(random, x, x + width), between(random, z, z + depth)];
        brush.fillRect(left, top, size, size);
    }
}

export function paintOldGround(park: OldPark, small: boolean): Texture {
    const texture = paint(small ? 14 : 24, EARTH, (brush) => {
        fill(brush, grown(park.railroad, 1.6), '#7d7a4a');
        fill(brush, park.railroad, '#7f9150');
        for (const { kind, outline } of park.areas) {
            fill(brush, outline, AREAS[kind]);
            stroke(brush, closed(outline), 0.2, AREAS[kind]);
        }
        for (const outline of park.lots) {
            fill(brush, outline, AREAS.asphalt);
            stroke(brush, closed(outline), 0.08, '#c6c2b6');
        }
        for (const { kind, outline, holes } of park.water) {
            stroke(brush, closed(outline), 0.7, BANKS[kind]);
            for (const hole of holes) {
                fill(brush, hole, kind === 'river' ? '#6f7f42' : BANKS[kind]);
                stroke(brush, closed(hole), 0.5, BANKS[kind]);
            }
        }
        for (const { kind, width, line } of park.ways) stroke(brush, line, width, WAYS[kind]);
        // The four beds in the middle of the hub, between its crossing paths.
        for (const [x, z] of [-1, 1].flatMap((a) => [-1, 1].map((b) => [a, b] as const))) {
            const [cx, cz] = [0.2 + x * 0.95, -33.3 + z * 0.98];
            fill(
                brush,
                [cx - 0.5, cz - 0.4, cx + 0.5, cz - 0.5, cx + 0.4, cz + 0.5, cx - 0.5, cz + 0.4],
                '#6d9445',
            );
        }
        fill(brush, [0.4, -15.3, -0.9, -13, 1.7, -13], '#6d9445');
        paintMainStreet(brush);
        stroke(brush, closed(park.autopia), 0.72, '#8f9a5a');
        stroke(brush, closed(park.autopia), 0.5, '#8d8c89');
        speckle(brush, small ? 7000 : 22_000);
    });
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

// Darkens the ground at the foot of walls and trees.
export function paintOldShade(park: OldPark, trees: Flat): Texture {
    return paint(5, '#ffffff', (brush) => {
        brush.globalAlpha = 0.55;
        for (const outline of [...Object.values(park.halls).flat(), ...park.hotel])
            stroke(brush, closed(outline), 0.5, '#000000');
        brush.globalAlpha = 0.3;
        brush.fillStyle = '#000000';
        for (let i = 0; i < trees.length; i += 2) {
            brush.beginPath();
            brush.arc(trees[i] ?? 0, trees[i + 1] ?? 0, 0.42, 0, 7);
            brush.fill();
        }
    });
}

const WARM = [
    [1.5, '#3a2410'],
    [0.6, '#4a3016'],
] as const;
const DIM = [[1.2, '#100b06']] as const;

export function paintOldLamps(park: OldPark, pools: readonly Pool[]): Texture {
    const plan: Lamplight = {
        paths: park.ways
            .filter(({ kind }) => kind !== 'dirt')
            .map(({ kind, line }) => ({ line, strokes: kind === 'paved' ? WARM : DIM })),
        plazas: park.areas.filter(({ kind }) => kind === 'paved').map(({ outline }) => outline),
        pools,
    };
    return paintLamplight(plan);
}
