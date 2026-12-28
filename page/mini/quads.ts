import { COLOURS, hasWindows, isFloodlit, type Kind } from './kinds';
import type { MiniPark } from './packed-park';

// Positions are whole steps of a twentieth of a block, so that they fit in 16 bits.
export const STEPS = 20;
const HEIGHT_STEPS = 6;
// How thick the slab of ground is.
const SLAB = 2 * STEPS;
export const BYTES_PER_CORNER = 12;
export const INDEXES_PER_QUAD = 6;

const FACES = { top: 0, north: 1, south: 2, west: 3, east: 4 } as const;
type Face = keyof typeof FACES;
type Corner = readonly [x: number, y: number, z: number];

export interface Quads {
    readonly count: number;
    readonly data: ArrayBuffer;
}

interface Pen {
    top(x: number, y: number, z: number, size: number): void;
    side(face: Exclude<Face, 'top'>, x: number, z: number, size: number, y: Span): void;
}
type Span = readonly [from: number, to: number];

// Which colour the block has, and what lights it after dark.
type Glow = 'none' | 'floodlit' | 'windows';
const GLOWS: Readonly<Record<Glow, number>> = { none: 0, floodlit: 128, windows: 255 };
interface Paint {
    readonly colour: number;
    readonly glow: Glow;
}

export function createPad() {
    const corners: { at: Corner; face: Face; paint: Paint }[] = [];

    function pen(paint: Paint): Pen {
        const quad = (face: Face, points: readonly Corner[]) => {
            for (const at of points) corners.push({ at, face, paint });
        };
        return {
            top(x, y, z, size) {
                const [east, south] = [x + size, z + size];
                quad('top', [
                    [x, y, z],
                    [x, y, south],
                    [east, y, south],
                    [east, y, z],
                ]);
            },
            side(face, x, z, size, [from, to]) {
                const [east, south] = [x + size, z + size];
                const ends = {
                    north: [east, z, x, z],
                    south: [x, south, east, south],
                    west: [x, z, x, south],
                    east: [east, south, east, z],
                }[face];
                const [ax = 0, az = 0, bx = 0, bz = 0] = ends;
                quad(face, [
                    [ax, to, az],
                    [ax, from, az],
                    [bx, from, bz],
                    [bx, to, bz],
                ]);
            },
        };
    }

    function finish(): Quads {
        const data = new ArrayBuffer(corners.length * BYTES_PER_CORNER);
        const view = new DataView(data);
        corners.forEach(({ at, face, paint }, i) => {
            const start = i * BYTES_PER_CORNER;
            at.forEach((value, axis) => view.setInt16(start + axis * 2, Math.round(value), true));
            view.setInt16(start + 6, FACES[face], true);
            // Red, green and blue, and then the glow.
            view.setUint32(start + 8, paint.colour * 256 + GLOWS[paint.glow], false);
        });
        return { count: corners.length / 4, data };
    }

    return { pen, finish };
}

const paintOf = (kind: Kind): Paint => ({
    colour: COLOURS[kind],
    glow: hasWindows(kind) ? 'windows' : isFloodlit(kind) ? 'floodlit' : 'none',
});

const NEIGHBOURS = [
    ['north', 0, -1],
    ['south', 0, 1],
    ['west', -1, 0],
    ['east', 1, 0],
] as const;

// Only the faces that can be seen, because the inside of the park would be most of the work.
export function parkQuads({ columns, rows, kinds, heights }: MiniPark): Quads {
    const pad = createPad();
    const topOf = (column: number, row: number): number => {
        const inside = column >= 0 && column < columns && row >= 0 && row < rows;
        const i = row * columns + column;
        if (!inside || kinds[i] === 'nothing') return -SLAB;
        return (heights[i] ?? 0) * HEIGHT_STEPS;
    };
    kinds.forEach((kind, i) => {
        if (kind === 'nothing') return;
        const [column, row] = [i % columns, Math.floor(i / columns)];
        const [x, z, top] = [column * STEPS, row * STEPS, topOf(column, row)];
        const pen = pad.pen(paintOf(kind));
        pen.top(x, top, z, STEPS);
        for (const [face, dx, dz] of NEIGHBOURS) {
            const low = topOf(column + dx, row + dz);
            if (low < top) pen.side(face, x, z, STEPS, [low, top]);
        }
    });
    return pad.finish();
}

export interface Cube {
    // The middle of the cube, counted in blocks.
    readonly at: Corner;
    readonly size: number;
    readonly colour: number;
}

export function cubeQuads(cubes: readonly Cube[]): Quads {
    const pad = createPad();
    for (const { at, size, colour } of cubes) {
        const [x, y, z] = at.map((value) => (value - size / 2) * STEPS) as [number, number, number];
        const pen = pad.pen({ colour, glow: 'floodlit' });
        const wide = size * STEPS;
        pen.top(x, y + wide, z, wide);
        for (const [face] of NEIGHBOURS) pen.side(face, x, z, wide, [y, y + wide]);
    }
    return pad.finish();
}

export function quadIndexes(quads: number): Uint32Array {
    const indexes = new Uint32Array(quads * INDEXES_PER_QUAD);
    for (let i = 0; i < quads; i++) {
        const first = i * 4;
        indexes.set([first, first + 1, first + 2, first, first + 2, first + 3], i * 6);
    }
    return indexes;
}
