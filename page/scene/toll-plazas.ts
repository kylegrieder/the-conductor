import type { Flat } from '../map/types';
import { addBox } from './boxes';
import type { Pieces, Put } from './pieces';
import { slopes } from './shapes';

interface Booth {
    readonly x: number;
    readonly z: number;
    readonly depth: number;
}

// The booths where the Pixar Place Hotel's lot is entered, under pale blue roofs.
const SOUTH: readonly Booth[] = [
    { x: -52.16, z: 53.92, depth: 0.52 },
    ...[-51.56, -50.98, -50.42, -49.84].map((x) => ({ x, z: 54.05, depth: 0.32 })),
];
// The booths of the hotels' road in the north, under green roofs.
const NORTH: readonly Booth[] = [-63.6, -63.12, -62.52, -62.02].map((x) => ({
    x,
    z: -28.92,
    depth: 0.3,
}));
export const TOLL_BOOTHS: readonly Booth[] = [...SOUTH, ...NORTH];
// Pale concrete without any roof over it, across every lane of the southern lot.
const SLAB = { x: [-54.08, -49.28], z: [53.4, 55.08] } as const;
const WIDE = 0.22;

function addBooth(put: Put, { x, z, depth }: Booth, roof: string): void {
    const [half, long] = [WIDE / 2 - 0.03, depth / 2 - 0.03];
    addBox(put, '#e4e2da', [x - half, x + half], [0, 0.26], [z - long, z + long]);
    put(slopes(WIDE, 0.07, depth, 0.3), roof, [x, 0.295, z]);
}

export function addTollPlazas(pieces: Pieces): void {
    const put = pieces.group(0, 0);
    addBox(put, '#cfcfc3', SLAB.x, [0, 0.035], SLAB.z);
    for (const x of [-53.76, -53.36, -52.96, -52.56, ...SOUTH.map((booth) => booth.x)])
        addBox(put, '#d8c9a4', [x - 0.03, x + 0.03], [0.02, 0.055], [53.45, 55.02]);
    SOUTH.forEach((booth) => addBooth(put, booth, '#b9d3e0'));
    NORTH.forEach((booth) => {
        addBooth(put, booth, '#4f9c86');
        // Clipped hedges between the lanes
        for (const [from, to] of [
            [-29.85, -29.25],
            [-28.6, -27.85],
        ] as const)
            addBox(put, '#5c6b45', [booth.x - 0.07, booth.x + 0.07], [0, 0.09], [from, to]);
    });
}

const box = (x0: number, x1: number, z0: number, z1: number): Flat => [
    ...[x0, z0, x1, z0],
    ...[x1, z1, x0, z1],
];
export const tollFootprints = (): readonly Flat[] => [
    box(...SLAB.x, ...SLAB.z),
    ...NORTH.map(({ x }) => box(x - 0.11, x + 0.11, -29.85, -27.85)),
];
