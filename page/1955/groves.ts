import { Color, Group, Mesh, Vector3, type BufferGeometry, type Object3D } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { instanced, type Instance } from '../scene/instances';
import { litMaterial, type Uniforms } from '../scene/materials';
import { createPieces } from '../scene/pieces';
import { lumpy } from '../scene/plant-shapes';
import { between, createRandom } from '../scene/random';
import { loft } from './solids';

interface Box {
    readonly x0: number;
    readonly x1: number;
    readonly z0: number;
    readonly z1: number;
}
export type Crop = 'oranges' | 'field' | 'windbreak';
export interface Plot extends Box {
    readonly crop: Crop;
}

// The land the park, its lots, the hotel and the roads had taken, where no orange tree was left.
export const CLEARED: readonly Box[] = [
    { x0: -50.8, x1: 33.2, z0: -59.4, z1: 23.8 },
    { x0: -67.2, x1: -50.8, z0: -16.4, z1: 20.2 },
    { x0: -7.4, x1: 14, z0: 23, z1: 65.4 },
];
// The Santa Ana Freeway was finished past the park only months before it opened.
export const FREEWAY = [
    [-165, -274.6],
    [225, 115.4],
] as const;
const VERGE = 3;
// The loops that brought its traffic down to Harbor Boulevard.
export const RAMPS = [
    { x: 31.2, z: -71.6, radius: 2.7 },
    { x: 37.6, z: -78.8, radius: 2.7 },
] as const;
export const DRIVE = { x: 0.5, from: 21.8, to: 65.6 } as const;
export const ROADS = {
    west: { x: -48.4, width: 0.9 },
    harbor: { x: 34.4, width: 0.9 },
    katella: { z: 66, width: 0.9 },
    ball: { z: -92, width: 0.9 },
} as const;

// Farmhouses still stood among the groves, each in a yard of its own.
export const FARMS: readonly (readonly [x: number, z: number, turn: number])[] = [
    [39, 5, 0.1],
    [41.4, 17, -1.5],
    [-43, 32, 1.6],
    [27, 40, 0],
    [38.6, -16, -1.5],
    [38, -46, -1.5],
    [38.8, -30, 1.6],
    [-52.6, 27, 1.5],
    [-20, 52, 3.1],
    [8, 70, 3.1],
    [-60, -34, 1.5],
    [52, 34, 0.4],
    [-30, -84, 0],
    [18, -78, 0.2],
];

const [BLOCK, LANE] = [20, 1.1];
const REACH = { x: 260, z: 240 } as const;
const [ACROSS, DOWN] = [0.72, 0.8];
// Beyond this only the rows can be told apart, not the trees in them.
const SINGLE: Box = { x0: -84, x1: 66, z0: -100, z1: 74 };

const overlap = (a: Box, b: Box, gap = 0) =>
    a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.z0 < b.z1 + gap && a.z1 > b.z0 - gap;
const inBox = ({ x0, x1, z0, z1 }: Box, x: number, z: number, gap = 0) =>
    x > x0 - gap && x < x1 + gap && z > z0 - gap && z < z1 + gap;

// Where the freeway, which runs at half a right angle, crosses a line from north to south.
const freewayAt = (x: number) => FREEWAY[0][1] + (x - FREEWAY[0][0]);
const onFreeway = (x: number, z: number, gap = 0) =>
    Math.abs(z - freewayAt(x)) * Math.SQRT1_2 < VERGE + gap ||
    RAMPS.some((ramp) => Math.hypot(x - ramp.x, z - ramp.z) < ramp.radius + 0.6 + gap);

export const isCleared = (x: number, z: number, gap = 0): boolean =>
    onFreeway(x, z, gap) ||
    CLEARED.some((box) => inBox(box, x, z, gap)) ||
    FARMS.some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 1.6 + gap) ||
    [ROADS.west, ROADS.harbor].some((road) => Math.abs(x - road.x) < 0.9 + gap) ||
    [ROADS.katella, ROADS.ball].some((road) => Math.abs(z - road.z) < 0.9 + gap);

// The countryside in square plots, most of them oranges and a few ploughed.
export function plots(): readonly Plot[] {
    const random = createRandom(61);
    const list: Plot[] = [];
    for (let x = -REACH.x; x < REACH.x; x += BLOCK)
        for (let z = -REACH.z; z < REACH.z; z += BLOCK) {
            const box = { x0: x, x1: x + BLOCK - LANE, z0: z, z1: z + BLOCK - LANE };
            const near = CLEARED.some((cleared) => overlap(box, cleared, 4));
            list.push({ ...box, crop: random() < (near ? 0.08 : 0.2) ? 'field' : 'oranges' });
        }
    return list;
}

const FIELDS = ['#8f7450', '#7c7650', '#96835c', '#6c7450'];

function singles(list: readonly Plot[]): readonly Instance[] {
    const random = createRandom(67);
    return list
        .filter(({ crop }) => crop === 'oranges')
        .flatMap(({ x0, x1, z0, z1 }) => {
            const spots: Instance[] = [];
            for (let x = x0 + 0.4; x < x1; x += ACROSS)
                for (let z = z0 + 0.4; z < z1; z += DOWN) {
                    if (!inBox(SINGLE, x, z) || isCleared(x, z, 0.4) || random() < 0.03) continue;
                    const size = between(random, 0.5, 0.64);
                    const colour = new Color('#46672c').multiplyScalar(between(random, 0.8, 1.15));
                    const turn = between(random, 0, 6);
                    spots.push({
                        at: [x, size * 0.42, z],
                        size: [size, size * 0.85, size],
                        turn,
                        colour,
                    });
                }
            return spots;
        });
}

// Whole rows as one low hedge each, for the groves that are only seen from far off.
function rows(list: readonly Plot[]): BufferGeometry {
    const strips = list
        .filter(({ crop }) => crop === 'oranges')
        .flatMap(({ x0, x1, z0, z1 }) => {
            if (x1 > SINGLE.x0 && x0 < SINGLE.x1 && z1 > SINGLE.z0 && z0 < SINGLE.z1) return [];
            const strip: BufferGeometry[] = [];
            const verge = (VERGE + 0.6) * Math.SQRT2;
            const parts = (x: number) =>
                [
                    [z0, Math.min(z1, freewayAt(x) - verge)],
                    [Math.max(z0, freewayAt(x) + verge), z1],
                ].filter(([from = 0, to = 0]) => to - from > 0.8);
            const lines = Array.from(
                { length: Math.ceil((x1 - x0 - 0.6) / (ACROSS * 2)) },
                (_, i) => x0 + 0.6 + i * ACROSS * 2,
            ).flatMap((x) => parts(x).map(([from, to]) => [x, from ?? z0, to ?? z1] as const));
            for (const [x, from, to] of lines)
                strip.push(
                    loft(
                        [new Vector3(x, 0, from), new Vector3(x, 0, to)],
                        [
                            [-0.52, 0],
                            [-0.3, 0.44],
                            [0.3, 0.44],
                            [0.52, 0],
                        ],
                    ),
                );
            return strip;
        });
    return mergeGeometries(strips);
}

const fields = (list: readonly Plot[]) =>
    list
        .filter(({ crop }) => crop === 'field')
        .flatMap((plot, i) =>
            clipped(plot).map((box) => ({ box, colour: FIELDS[i % FIELDS.length] ?? '#9a7a4e' })),
        );

// What is left of a field once the cleared land is taken from it, which is all or nothing.
const clipped = (plot: Plot): readonly Box[] =>
    CLEARED.some((cleared) => overlap(plot, cleared)) ? [] : [plot];

// Tall eucalyptus rows sheltered the groves from the dry wind off the desert.
function windbreaks(): readonly Instance[] {
    const random = createRandom(71);
    const lines: readonly (readonly [number, number, number, number])[] = [
        [-46, -60.4, 30, -60.4],
        [36.4, -58, 36.4, -31],
        [14, 45, 33, 45],
        [-83, -61, -51, -61],
        [-70, 24, -70, 64],
        [38, 41, 64, 41],
        [-46, 44.5, -10, 44.5],
        [56, -80, 56, -20],
    ];
    return lines.flatMap(([x0, z0, x1, z1]) => {
        const count = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.75);
        return Array.from({ length: count }, (_, i): readonly Instance[] => {
            const [x, z] = [x0 + ((x1 - x0) * i) / count, z0 + ((z1 - z0) * i) / count];
            const tall = between(random, 1.5, 2.3);
            const colour = new Color('#5b7046').multiplyScalar(between(random, 0.75, 1.1));
            if (onFreeway(x, z, 0.5)) return [];
            return [{ at: [x, tall * 0.5, z], size: [0.75, tall * 0.95, 0.75], turn: i, colour }];
        }).flat();
    });
}

export interface Groves {
    readonly object: Object3D;
    setShare(share: number): void;
}

export function createGroves(uniforms: Uniforms): Groves {
    const list = plots();
    const leaf = litMaterial(uniforms, { surface: 'leaf' });
    // Shuffled, so that thinning them out leaves no hole.
    const random = createRandom(73);
    const trees = singles(list)
        .map((tree) => ({ tree, order: random() }))
        .toSorted((a, b) => a.order - b.order)
        .map(({ tree }) => tree);
    const oranges = instanced(lumpy(0), leaf, trees);
    const tall = instanced(lumpy(0), leaf, windbreaks());
    oranges.castShadow = false;
    const far = new Mesh(rows(list), litMaterial(uniforms, { surface: 'leaf', colour: '#48682f' }));
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    for (const { box, colour } of fields(list)) {
        const { x0, x1, z0, z1 } = box;
        const middle = (x0 + x1) / 2;
        const half = (x1 - x0) / 2;
        const line = [new Vector3(middle, 0, z0), new Vector3(middle, 0, z1)];
        const flat = loft(line, [
            [half, 0],
            [-half, 0],
        ]);
        put(flat, colour, [0, 0.012, 0]);
    }
    const soil = pieces.build(uniforms);
    soil.castShadow = false;
    return {
        object: new Group().add(oranges, tall, far, soil),
        setShare: (share) => {
            oranges.count = Math.round(trees.length * Math.max(0.45, share));
        },
    };
}
