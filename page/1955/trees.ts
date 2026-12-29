import { Color, ConeGeometry, Group, type Object3D } from 'three';

import type { Flat } from '../map/types';
import { instanced, type Instance } from '../scene/instances';
import { litMaterial, type Uniforms } from '../scene/materials';
import { lumpy, palmGeometry } from '../scene/plant-shapes';
import { between, createRandom, pick } from '../scene/random';
import type { OldPark } from './old-park';
import { onPlot } from './plots';
import { HUB_BEDS } from './promenades';
import { roomIn, scatter } from './room';
import { loopOf } from './solids';

type Kind = 'round' | 'shrub' | 'palm' | 'conifer';
export interface OldTree {
    readonly kind: Kind;
    readonly x: number;
    readonly z: number;
    readonly size: number;
}

const LEAVES = ['#4a6b36', '#58763c', '#3d5f35', '#667f45', '#6b7b40'] as const;

// Where things were planted, how thickly, and how tall they had grown by the end of the year.
const BEDS: readonly {
    readonly kinds: readonly [Kind, ...Kind[]];
    readonly count: number;
    readonly size: readonly [number, number];
    readonly outline: Flat;
}[] = [
    // The jungle, densest of all.
    {
        kinds: ['round', 'palm', 'round', 'shrub', 'palm'],
        count: 900,
        size: [0.45, 0.95],
        outline: [-17, -26, -5, -26.6, -4.2, -19, -5.2, -11.6, -9, -10.6, -16.4, -12.6, -18.4, -20],
    },
    // The wooded island.
    {
        kinds: ['round', 'round', 'shrub'],
        count: 330,
        size: [0.4, 0.85],
        outline: [
            -30.4, -47, -26, -54, -21, -53, -21, -47.4, -26, -42.5, -17.6, -38, -17.8, -31, -20.6,
            -29.8, -27, -39.4,
        ],
    },
    // The far bank of the river, up to the railroad.
    {
        kinds: ['round', 'shrub', 'conifer'],
        count: 620,
        size: [0.4, 0.9],
        outline: [
            -35, -42, -34, -50, -30, -55, -21, -56.4, -18.6, -54, -21, -55.8, -30, -52, -33.4, -46,
            -29.6, -38.6, -21, -26.8, -17, -26, -12, -13, -10.4, -10.8,
        ],
    },
    // Both sides of the castle, whose banks were still nearly bare, and round the hub.
    {
        kinds: ['round', 'conifer', 'round', 'shrub'],
        count: 130,
        size: [0.35, 0.8],
        outline: [-6.4, -41, -6.2, -31.8, -2.6, -35.4, -2.4, -39.6, -2.8, -41.8],
    },
    {
        kinds: ['round', 'conifer', 'round', 'shrub'],
        count: 95,
        size: [0.35, 0.75],
        outline: [2.6, -41.6, 1.8, -36, 5.4, -34.6, 6, -38.6, 5.8, -41.6],
    },
    {
        kinds: ['round', 'shrub'],
        count: 130,
        size: [0.4, 0.8],
        outline: [-6.4, -31, -7, -25, -4.6, -23, -3.4, -26, -3.6, -30.4],
    },
    {
        kinds: ['round', 'shrub'],
        count: 90,
        size: [0.4, 0.7],
        outline: [3, -31.6, 7.4, -31.4, 8.8, -27, 14, -26, 17, -28.6, 18.4, -24, 9, -23, 5, -30],
    },
    // The desert keeps a few low bushes, and pines not much taller than a guest.
    {
        kinds: ['conifer'],
        count: 90,
        size: [0.12, 0.18],
        outline: [-7, -39, -15, -38, -22, -42, -23, -46, -19, -54, -9, -55, -7, -48],
    },
    {
        kinds: ['shrub'],
        count: 200,
        size: [0.18, 0.4],
        outline: [-7, -39, -15, -38, -22, -42, -23, -46, -19, -54, -9, -55, -7, -48],
    },
    {
        kinds: ['shrub', 'round'],
        count: 90,
        size: [0.2, 0.42],
        outline: [-5.6, -56, 7, -56, 8, -50, -5.8, -50.8],
    },
    {
        kinds: ['shrub', 'shrub', 'round'],
        count: 260,
        size: [0.22, 0.6],
        outline: [8.8, -55.6, 25, -55.4, 25, -48, 15, -44.2, 14, -40, 9.4, -40.6],
    },
    {
        kinds: ['shrub', 'round'],
        count: 170,
        size: [0.25, 0.6],
        outline: [21.4, -52, 29.8, -52, 30.2, -36, 21.4, -39],
    },
    // Behind Main Street and in front of the gates.
    {
        kinds: ['round', 'shrub'],
        count: 150,
        size: [0.4, 0.8],
        outline: [-3.6, -26, -5, -20, -4.6, -11, -9.4, -10, -5.4, -23],
    },
    {
        kinds: ['round', 'shrub'],
        count: 60,
        size: [0.35, 0.7],
        outline: [4.6, -25, 6, -10.4, 12, -10, 14, -16, 9, -24],
    },
];

function streetTrees(): readonly OldTree[] {
    const square = [
        [-0.6, -13.25],
        [1.4, -13.25],
        [-0.1, -14.5],
        [0.9, -14.5],
    ].map(([x = 0, z = 0]) => ({ x, z }));
    // Young trees in a row along each kerb of Main Street, and on Town Square's lawns.
    const street = [-28.4, -26.6, -23.6, -22.4, -20, -18.6].flatMap((z) =>
        [-0.12, 0.86].map((x): OldTree => ({ kind: 'round', x, z, size: 0.2 })),
    );
    const hub = HUB_BEDS.flatMap((_, i) =>
        [0.4, 0.72, 1.06].map((turn, j): OldTree => {
            const [angle, reach] = [(i * Math.PI) / 2 + turn, j === 1 ? 1 : 1.35];
            const [x, z] = [0.1 + Math.cos(angle) * reach, -33.3 + Math.sin(angle) * reach];
            return { kind: 'round', x, z, size: 0.4 + ((i + j) % 3) * 0.08 };
        }),
    );
    return [
        ...hub,
        ...street,
        ...square.map((at): OldTree => ({ kind: 'round', ...at, size: 0.3 })),
    ];
}

export function oldTrees(park: OldPark): readonly OldTree[] {
    const random = createRandom(31);
    const clear = roomIn(park);
    const [depotX, depotZ] = park.spots['frontierland-station'] ?? [0, 0];
    const byDepot = (x: number, z: number) => Math.hypot(x - depotX, z - depotZ);
    const beds = BEDS.flatMap(({ kinds, count, size, outline }) =>
        scatter(outline, count, random).flatMap(([x, z]): OldTree[] => {
            const kind = pick(random, kinds);
            const wide = between(random, ...size);
            const isFree = byDepot(x, z) >= 2.4 && !onPlot(x, z, wide / 2);
            return !isFree || !clear(x, z, kind === 'shrub' ? 0.12 : 0.24)
                ? []
                : [{ kind, x, z, size: wide }];
        }),
    );
    // The earth bank round the park was thickly planted, to keep the outside world out of sight.
    const loop = loopOf(park.railroad);
    const bank = Array.from({ length: 900 }, (_, i): OldTree => {
        const share = i / 900;
        const [at, ahead] = [loop.getPointAt(share), loop.getTangentAt(share)];
        const out = between(random, 0.7, 1.7) * outwards(park);
        const size = between(random, 0.3, 0.75);
        const kind = pick<Kind>(random, ['round', 'shrub', 'round', 'conifer']);
        return { kind, x: at.x + ahead.z * out, z: at.z - ahead.x * out, size };
    }).filter(
        ({ x, z }) => byDepot(x, z) > 2.4 && !(z > -12 && x > -11 && x < 12) && clear(x, z, 0.3),
    );
    return [...streetTrees(), ...beds, ...bank];
}

// Which side of the railroad's line is the outside, whichever way round it was mapped.
export function outwards({ railroad }: OldPark): 1 | -1 {
    let doubled = 0;
    for (let i = 0; i < railroad.length; i += 2) {
        const [x = 0, z = 0] = [railroad[i], railroad[i + 1]];
        const [nx = 0, nz = 0] = [
            railroad[(i + 2) % railroad.length],
            railroad[(i + 3) % railroad.length],
        ];
        doubled += x * nz - nx * z;
    }
    return doubled > 0 ? 1 : -1;
}

function shapeOf({ kind, x, z, size }: OldTree, random: () => number): Instance {
    const turn = between(random, 0, 6);
    const colour = new Color(pick(random, LEAVES)).multiplyScalar(between(random, 0.8, 1.2));
    if (kind === 'palm') return { at: [x, 0, z], size: [size, size * 1.2, size], turn };
    if (kind === 'conifer') {
        const dark = colour.multiplyScalar(0.72);
        return { at: [x, 0, z], size: [size * 0.6, size * 1.8, size * 0.6], turn, colour: dark };
    }
    const up = kind === 'shrub' ? size * 0.3 : size * 0.72;
    return { at: [x, up, z], size: [size, size, size], turn, colour };
}

export interface Trees {
    readonly object: Object3D;
    setShare(share: number): void;
}

export function createTrees(trees: readonly OldTree[], uniforms: Uniforms): Trees {
    const random = createRandom(37);
    const leaf = litMaterial(uniforms, { surface: 'leaf' });
    const plain = litMaterial(uniforms, { surface: 'plain', vertexColors: true });
    const shuffled = trees
        .map((tree) => ({ tree, order: random() }))
        .toSorted((a, b) => a.order - b.order)
        .map(({ tree }) => tree);
    const of = (...kinds: readonly Kind[]) =>
        shuffled.filter(({ kind }) => kinds.includes(kind)).map((tree) => shapeOf(tree, random));
    const meshes = [
        instanced(lumpy(1), leaf, of('round')),
        instanced(lumpy(0), leaf, of('shrub')),
        instanced(new ConeGeometry(0.42, 1, 7, 1).translate(0, 0.5, 0), leaf, of('conifer')),
        instanced(palmGeometry(), plain, of('palm')),
    ];
    const counts = meshes.map(({ count }) => count);
    return {
        object: new Group().add(...meshes),
        setShare: (share) =>
            meshes.forEach((mesh, i) => (mesh.count = Math.round((counts[i] ?? 0) * share))),
    };
}
