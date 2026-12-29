import type { Object3D } from 'three';

import { createGlow } from '../scene/glow';
import type { Pool } from '../scene/lamplight';
import type { Uniforms } from '../scene/materials';
import { segments } from '../scene/outline';
import { isWalked, type OldPark } from './old-park';

const [GAP, HEIGHT] = [1.7, 0.42];
type Light = readonly [x: number, y: number, z: number, colour: readonly [number, number, number]];

const AMBER = [1, 0.62, 0.28] as const;
const [RED, WHITE, BLUE] = [
    [1, 0.16, 0.08],
    [1, 0.9, 0.72],
    [0.3, 0.5, 1],
] as const;

function posts(park: OldPark): readonly Light[] {
    return park.ways
        .filter(({ kind }) => isWalked(kind))
        .flatMap(({ line, width }) =>
            segments(line).flatMap(([from, to], i) => {
                const long = from.distanceTo(to);
                const count = Math.floor(long / GAP) || Number(i % 3 === 0);
                return Array.from({ length: count }, (_, j): Light => {
                    const { x, y } = from.clone().lerp(to, (j + 0.5) / count);
                    const side = ((i + j) % 2 ? 1 : -1) * (width / 2 + 0.05);
                    const [dx, dz] = [(to.x - from.x) / long, (to.y - from.y) / long];
                    return [x + dz * side, HEIGHT, y - dx * side, AMBER];
                });
            }),
        );
}

// Strings of bulbs on the carrousel, the big top, the Mark Twain's landing and the rocket's foot.
const round = (x: number, y: number, z: number, radius: number, count: number): readonly Light[] =>
    Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2;
        return [
            x + Math.cos(angle) * radius,
            y,
            z + Math.sin(angle) * radius,
            i % 2 ? WHITE : AMBER,
        ];
    });

export const lightsOf = ({ spots }: OldPark): readonly Light[] => {
    const at = (id: string) => spots[id] ?? [0, 0];
    const [cx, cz] = at('circus');
    const [mx, mz] = at('moonliner');
    const [hx, hz] = at('carrousel');
    return [
        ...round(hx, 0.74, hz, 1.14, 24),
        ...round(cx, 0.72, cz, 1.95, 30),
        [mx, 3.62, mz, RED],
        ...round(mx, 0.12, mz, 0.7, 6),
        ...Array.from({ length: 7 }, (_, i): Light => [22.4 + i * 0.5, 0.62, -36.5, BLUE]),
    ];
};

export function poolsOf(park: OldPark): readonly Pool[] {
    const { spots } = park;
    const pool = (id: string, reach: number, colour: string, strength: number, high = 0.4) => {
        const [x, z] = spots[id] ?? [0, 0];
        return { x, z, reach, colour, strength, high };
    };
    return [
        ...posts(park).map(([x, , z]) => ({ x, z, reach: 1.3, colour: '#ffb060', strength: 0.3 })),
        pool('moonliner', 3, '#cfd8ff', 0.75, 1),
        pool('castle', 4, '#9fb4ff', 0.6, 0.9),
        pool('carrousel', 3, '#ffc070', 0.6),
        pool('circus', 3.4, '#ffb070', 0.6),
        pool('clock', 2, '#ffe0b0', 0.5),
        pool('mark-twain', 2.6, '#ffc890', 0.5),
        pool('golden-horseshoe', 2.4, '#ffc070', 0.5),
        { x: 0.4, z: -5, reach: 4.6, colour: '#ffd9a0', strength: 0.5, high: 0.5 },
        pool('station', 3.4, '#ffc890', 0.55),
        pool('rocket-to-the-moon', 3, '#ffb0a0', 0.4),
        ...[-28.5, -25.5, -22.5, -19.5, -16.5, -13.5].map((z) => ({
            ...{ x: 0.4, z, reach: 3, colour: '#ffc070' },
            ...{ strength: 0.5, high: 0.35 },
        })),
    ];
}

export function createOldLamps(park: OldPark, uniforms: Uniforms): readonly Object3D[] {
    const glow = (lights: readonly Light[], size: number, strength: number) =>
        createGlow(
            lights.flatMap(([x, y, z]) => [x, y, z]),
            lights.flatMap(([, , , colour]) => [...colour]),
            { size, strength },
            uniforms,
        );
    return [glow(posts(park), 0.42, 0.62), glow(lightsOf(park), 0.2, 1.1)];
}
