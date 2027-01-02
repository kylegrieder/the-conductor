import { BufferGeometry, Float32BufferAttribute, Object3D } from 'three';

import { addLetter } from './block-letters';
import type { Pieces, Put } from './pieces';
import { between, createRandom } from './random';

type Corner = readonly [x: number, y: number, z: number];
type Spot = readonly [x: number, z: number];

function facets(points: readonly Corner[]): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
}
type Four = readonly [a: Corner, b: Corner, c: Corner, d: Corner];
// A slab with four corners, clockwise from above, and walls down to where each corner is sunk.
function slab([a, b, c, d]: Four, sink: (corner: Corner) => number): readonly Corner[] {
    const low = (corner: Corner): Corner => [corner[0], sink(corner), corner[2]];
    const wall = (p: Corner, q: Corner) => [p, low(p), low(q), p, low(q), q];
    return [...[a, d, c, a, c, b], ...wall(d, c), ...wall(c, b), ...wall(b, a), ...wall(a, d)];
}

// The hillside sewn from flower beds like a quilt, in strips between the little railroad's tracks.
export const QUILT_STRIPS = [
    { west: -1.25, east: 2.1, back: [0.34, -55.12], front: [0.3, -54.96], rows: 1, patches: 15 },
    { west: -1.3, east: 2.6, back: [0.29, -54.9], front: [0.1, -54.3], rows: 3, patches: 17 },
    { west: -1.3, east: 1.6, back: [0.08, -54.05], front: [0.04, -53.9], rows: 1, patches: 13 },
] as const;
const FLOWERS = [
    '#8a3030',
    '#b98a3a',
    '#6f7a3f',
    '#b5502f',
    '#8a9a6a',
    '#cdb58a',
    '#7a4a34',
    '#4f7a3c',
] as const;
const SEAM = '#d9cfae';

export function addQuilt(put: Put): void {
    const dice = createRandom(55);
    for (const { west, east, back, front, rows, patches } of QUILT_STRIPS) {
        const at = (along: number, down: number, lift = 0): Corner => [
            west + (east - west) * along,
            back[0] + (front[0] - back[0]) * down + lift,
            back[1] + (front[1] - back[1]) * down,
        ];
        put(facets(slab([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], () => 0)), SEAM, [0, 0, 0]);
        // Corners pushed about at random, except along the outside
        const corners = Array.from({ length: rows + 1 }, (_, row) =>
            Array.from({ length: patches + 1 }, (_, i): Spot => {
                const [edgeX, edgeZ] = [i === 0 || i === patches, row === 0 || row === rows];
                const along = i + (edgeX ? 0 : between(dice, -0.3, 0.3));
                return [along / patches, (row + (edgeZ ? 0 : between(dice, -0.25, 0.25))) / rows];
            }),
        );
        for (let row = 0; row < rows; row++) {
            for (let i = 0; i < patches; i++) {
                const four = [
                    corners[row]?.[i],
                    corners[row]?.[i + 1],
                    corners[row + 1]?.[i + 1],
                    corners[row + 1]?.[i],
                ].flatMap((spot) => (spot ? [spot] : []));
                const [mx, mz] = [0, 1].map(
                    (k) => four.reduce((sum, p) => sum + (p[k] ?? 0), 0) / 4,
                );
                const [a, b, c, d] = four.map(([x, z]) =>
                    at(x + ((mx ?? 0) - x) * 0.14, z + ((mz ?? 0) - z) * 0.14, 0.012),
                );
                if (!a || !b || !c || !d) continue;
                const colour = FLOWERS[Math.floor(dice() * FLOWERS.length)] ?? FLOWERS[0];
                put(facets(slab([a, b, c, d], ([, y]) => y - 0.03)), colour, [0, 0, 0]);
            }
        }
    }
}

// Names planted in pale flowers on curved maroon beds, each read from the south.
export const NAME_BEDS: readonly { readonly name: string; readonly line: readonly Spot[] }[] = [
    {
        name: 'CASEY JR',
        line: [
            [-3.5, -51.95],
            [-2.85, -52.02],
            [-2.3, -52.3],
            [-1.85, -52.72],
        ],
    },
    {
        name: 'STORYBOOK LAND',
        line: [
            [4.85, -50.82],
            [5.6, -50.98],
            [6.1, -51.42],
            [6.4, -52],
        ],
    },
];

function along(line: readonly Spot[], share: number): { readonly at: Spot; readonly turn: number } {
    const steps = line.length - 1;
    const step = Math.min(Math.floor(share * steps), steps - 1);
    const [from, to] = [line[step] ?? [0, 0], line[step + 1] ?? [0, 0]];
    const part = share * steps - step;
    return {
        at: [from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part],
        turn: Math.atan2(from[1] - to[1], to[0] - from[0]),
    };
}

const BED = 0.07;
const LOOK = { colour: '#e3cfa0', height: 0.17, thick: 0.034, flat: true } as const;

// Lays an upright letter on its back, to be read from the path.
const lying =
    (put: Put): Put =>
    (geometry, colour, at, adjust) => {
        const stroke = new Object3D();
        stroke.position.set(...at);
        adjust?.(stroke);
        stroke.updateMatrix();
        geometry.applyMatrix4(stroke.matrix).translate(0, -LOOK.height / 2, 0);
        put(geometry.rotateX(-Math.PI / 2), colour, [0, 0, 0]);
    };

export function addNameBeds(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    for (const { name, line } of NAME_BEDS) {
        const edge = (out: number, high: number) =>
            line.map((_, i): Corner => {
                const { at, turn } = along(line, i / (line.length - 1));
                return [at[0] + Math.sin(turn) * out, high, at[1] + Math.cos(turn) * out];
            });
        const [inner, outer] = [edge(-0.14, BED), edge(0.14, BED)];
        const bed = inner.slice(1).flatMap((b, i) => {
            const [a, c, d] = [inner[i], outer[i + 1], outer[i]];
            return a && c && d ? slab([a, b, c, d], () => 0) : [];
        });
        put(facets(bed), '#6e2a2c', [0, 0, 0]);
        const size = Math.min(1, 12 / name.length);
        [...name].forEach((letter, i) => {
            const { at, turn } = along(line, (i + 0.5) / name.length);
            const put = pieces.group(at[0], at[1], size, { turn, base: BED + 0.006 });
            addLetter(lying(put), letter, 0, LOOK);
        });
    }
}
