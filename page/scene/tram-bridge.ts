import { BoxGeometry, type Mesh, type Vector2 } from 'three';

import type { ResortMap } from '../map/types';
import type { Uniforms } from './materials';
import { segments } from './outline';
import { createPieces } from './pieces';
import { bridges, LANE } from './streets';

const STEP = 0.4;
const REACH = 11;
const [WALL, DECK] = ['#d3cdbf', '#8f8d86'];
// Half the opening that the trams pass through.
const GAP = 0.62;

const gapTo = (at: Vector2, [a, b]: readonly [Vector2, Vector2]): number => {
    const way = b.clone().sub(a);
    const share = at.clone().sub(a).dot(way) / (way.lengthSq() || 1);
    return at.distanceTo(a.clone().addScaledVector(way, Math.min(Math.max(share, 0), 1)));
};

interface Slice {
    readonly at: Vector2;
    readonly turn: number;
    readonly long: number;
    readonly half: number;
    readonly up: number;
}

// Short pieces of every street, wherever it climbs over the trams' road.
function slices(map: ResortMap, away: (at: Vector2) => number): readonly Slice[] {
    const rise = bridges(map);
    const streets = map.streets.filter(({ kind }) => kind !== 'freeway');
    return streets.flatMap(({ line, lanes }) =>
        segments(line).flatMap(([a, b]) => {
            const steps = Math.max(1, Math.round(a.distanceTo(b) / STEP));
            return Array.from({ length: steps }, (_, i): Slice => {
                const at = a.clone().lerp(b, (i + 0.5) / steps);
                return {
                    at,
                    turn: Math.atan2(b.x - a.x, b.y - a.y),
                    long: a.distanceTo(b) / steps,
                    half: (lanes * LANE) / 2 + 0.03,
                    up: rise(at.x, at.y),
                };
            }).filter(({ at, up }) => up > 0.02 && away(at) < REACH);
        }),
    );
}

// Walls that carry the streets up and over the trams' road, open where the trams go through.
export function createTramBridge(map: ResortMap, uniforms: Uniforms): Mesh {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    const tramway = segments(map.surroundings.tramway);
    const away = (at: Vector2) => Math.min(...tramway.map((part) => gapTo(at, part)));
    for (const { at, turn, long, half, up } of slices(map, away)) {
        const block = (x: number, wide: number, low: number, high: number) =>
            new BoxGeometry(wide, high - low, long + 0.03)
                .translate(x, (low + high) / 2, 0)
                .rotateY(turn);
        for (const side of [-1, 1]) {
            const [x, z] = [Math.cos(turn) * half * side, -Math.sin(turn) * half * side];
            const open = away(at.clone().set(at.x + x, at.y + z)) < GAP;
            put(block(half * side, 0.06, open ? up - 0.05 : 0, up + 0.13), WALL, [at.x, 0, at.y]);
        }
        if (away(at) < GAP + half) {
            put(block(0, half * 2 - 0.06, up - 0.04, up + 0.02), DECK, [at.x, 0, at.y]);
        }
    }
    return pieces.build(uniforms);
}
