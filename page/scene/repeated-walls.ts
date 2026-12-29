import type { Vector2 } from 'three';

import { filedBoxes } from './filed-boxes';
import { extent, type Ring } from './outline';

export interface Block {
    readonly corners: Ring;
    readonly height: number;
}
type Edge = readonly [from: Vector2, to: Vector2];
type Span = readonly [from: number, to: number];
export type Exposed = (from: Vector2, to: Vector2) => readonly Edge[];

const CLOSE = 0.004;

// The part of a wall, as shares of its length, along which another edge runs the same way.
function covered([from, to]: Edge, [a, b]: Edge): readonly Span[] {
    const [x, z] = [to.x - from.x, to.y - from.y];
    const length = Math.hypot(x, z);
    if (length < CLOSE || (b.x - a.x) * x + (b.y - a.y) * z <= 0) return [];
    const off = (at: Vector2) => Math.abs((at.x - from.x) * z - (at.y - from.y) * x) / length;
    if (Math.max(off(a), off(b)) > CLOSE) return [];
    const along = (at: Vector2) => ((at.x - from.x) * x + (at.y - from.y) * z) / length ** 2;
    const [start, end] = [Math.max(0, along(a)), Math.min(1, along(b))];
    return (end - start) * length > CLOSE ? [[start, end]] : [];
}

const without = (spans: readonly Span[], [start, end]: Span): readonly Span[] =>
    spans.flatMap(([from, to]): readonly Span[] => [
        ...(start > from ? [[from, Math.min(start, to)] as const] : []),
        ...(end < to ? [[Math.max(end, from), to] as const] : []),
    ]);

// The map often has a building inside another, and their two walls in one plane would flicker.
export function exposedWalls(blocks: readonly Block[]): (block: Block) => Exposed {
    const edges = filedBoxes(
        blocks.flatMap((block, order) =>
            block.corners.map((from, i) => {
                const to = block.corners[(i + 1) % block.corners.length] ?? from;
                return { block, order, edge: [from, to] as const, box: extent([from, to]) };
            }),
        ),
        () => CLOSE,
    );
    const orders = new Map(blocks.map((block, order) => [block, order]));
    return (block) => {
        const own = orders.get(block) ?? 0;
        const hides = ({ block: { height }, order }: { block: Block; order: number }) =>
            height > block.height || (height === block.height && order < own);
        return (from, to) => {
            const { x0, x1, z0, z1 } = extent([from, to]);
            const spans = edges(x0, x1, z0, z1)
                .filter(hides)
                .flatMap(({ edge }) => covered([from, to], edge));
            const left = spans.reduce(without, [[0, 1]] as readonly Span[]);
            const at = (share: number) => from.clone().lerp(to, share);
            return left.map(([start, end]) => [at(start), at(end)] as const);
        };
    };
}
