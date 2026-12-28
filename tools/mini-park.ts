import type { Kind } from '../page/mini/kinds';
import type { MiniPark } from '../page/mini/packed-park';
import type { Flat, Landmark, ResortMap } from '../page/map/types';
import { RIDES } from '../shared/rides';

const [WEST, NORTH, COLUMNS, ROWS] = [-43, -76, 78, 136];
const STEPS_PER_UNIT = 1 / 0.3;
const SAMPLES = [-1 / 3, 0, 1 / 3];
// Low buildings would vanish at this size, so everything stands taller than it is.
const TALLER = 1.7;
// Fewer trees than this in a square are left out, or they would speckle the whole park.
const GROVE = 2;
// The widest gap that is filled, counted from either side of it.
const REACH = 14;
const ROOFS: readonly Kind[] = ['terracotta', 'cream', 'slate', 'terracotta', 'cream', 'teal'];

interface Block {
    readonly kind: Kind;
    readonly height: number;
}
type Paint = (x: number, z: number) => Block | undefined;

function contains(line: Flat, x: number, z: number): boolean {
    let inside = false;
    for (let i = 0, j = line.length - 2; i < line.length; j = i, i += 2) {
        const [ax = 0, az = 0, bx = 0, bz = 0] = [line[i], line[i + 1], line[j], line[j + 1]];
        if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    }
    return inside;
}

interface Box {
    readonly outline: Flat;
    readonly holes: readonly Flat[];
    readonly block: Block;
    readonly edges: readonly [number, number, number, number];
}

function boxOf(outline: Flat, block: Block, holes: readonly Flat[] = []): Box {
    const xs = outline.filter((_, i) => i % 2 === 0);
    const zs = outline.filter((_, i) => i % 2 === 1);
    const edges = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] as const;
    return { outline, holes, block, edges };
}

const blockAt = (boxes: readonly Box[], x: number, z: number): Block | undefined =>
    boxes.findLast(({ edges: [west, east, north, south], outline, holes }) => {
        const near = x >= west && x <= east && z >= north && z <= south;
        return near && contains(outline, x, z) && !holes.some((hole) => contains(hole, x, z));
    })?.block;

const touches = ({ edges: [west, east, north, south] }: Box, x: number, z: number): boolean =>
    x > west - 1 && x < east + 1 && z > north - 1 && z < south + 1;

// Later layers cover earlier ones.
function groundOf(map: ResortMap): readonly Box[] {
    const low = (outlines: readonly Flat[], kind: Kind) =>
        outlines.map((outline) => boxOf(outline, { kind, height: 1 }));
    const green = map.green.map(({ kind, outline }) => {
        const wooded = kind === 'wood' ? ({ kind: 'tree', height: 3 } as const) : undefined;
        return boxOf(outline, wooded ?? { kind: kind === 'sand' ? 'sand' : 'grass', height: 1 });
    });
    return [
        ...low(map.roads, 'road'),
        ...low(map.parking, 'road'),
        ...low(map.paths, 'path'),
        ...low(map.plazas, 'path'),
        ...green,
        ...map.water.map(({ outline, holes }) =>
            boxOf(outline, { kind: 'water', height: 0 }, holes),
        ),
        ...map.rocks.map((outline) => boxOf(outline, { kind: 'rock', height: 3 })),
        ...map.mesas.map(({ outline }) => boxOf(outline, { kind: 'redrock', height: 5 })),
    ];
}

function buildingsOf(map: ResortMap): readonly Box[] {
    return map.buildings.map(({ outline, holes, height }, i) => {
        const kind = ROOFS[i % ROOFS.length] ?? 'cream';
        const steps = Math.max(2, Math.round(height * TALLER * STEPS_PER_UNIT));
        return boxOf(outline, { kind, height: steps + 1 }, holes);
    });
}

interface Peak {
    readonly height: number;
    readonly foot: Kind;
    readonly top: Kind;
    readonly topFrom: number;
    // Above 1 for a dome and below it for a sharp point.
    readonly round: number;
    readonly wide: number;
}
// Far larger than life, because at their true size they would be lost among the roofs.
const PEAKS: Readonly<Partial<Record<Landmark, Peak>>> = {
    matterhorn: { height: 35, foot: 'rock', top: 'snow', topFrom: 0.4, round: 0.85, wide: 4.6 },
    space: { height: 17, foot: 'white', top: 'white', topFrom: 1, round: 1.7, wide: 6 },
    grizzly: { height: 26, foot: 'rock', top: 'rock', topFrom: 1, round: 0.9, wide: 4.6 },
    butte: { height: 20, foot: 'redrock', top: 'redrock', topFrom: 1, round: 1, wide: 4 },
};
const THUNDER: Peak = {
    height: 21,
    foot: 'redrock',
    top: 'redrock',
    topFrom: 1,
    round: 1,
    wide: 4.6,
};

function peaksOf(map: ResortMap): Paint {
    const thunder = map.mesas.find(({ kind }) => kind === 'thunder');
    if (!thunder) throw new Error('Big Thunder Mountain is not on the map');
    const { edges } = boxOf(thunder.outline, { kind: 'redrock', height: 0 });
    const places = [
        ...Object.entries(PEAKS).map(([name, peak]) => {
            const [x, z] = map.landmarks[name as Landmark];
            return { ...peak, x, z };
        }),
        { ...THUNDER, x: (edges[0] + edges[1]) / 2, z: (edges[2] + edges[3]) / 2 } as const,
    ];
    return (x, z) => {
        for (const { x: cx, z: cz, wide, round, height, topFrom, top, foot } of places) {
            const away = Math.hypot(x - cx, z - cz) / wide;
            if (away >= 1) continue;
            const share = (1 - away ** round) ** (1 / round);
            const kind = share > topFrom ? top : foot;
            return { kind, height: Math.max(2, Math.round(height * share)) };
        }
        return undefined;
    };
}

// From north to south, with a letter for the walls or a spire and then the height.
const CASTLE = [
    'c08 c08 c08 c12 c12 c12 c08 c08 c08',
    's15 c09 s19 c12 s24 c12 s19 c09 s15',
    'c08 c08 c12 s26 s34 s26 c12 c08 c08',
    's15 c09 s17 c10 c12 c10 s17 c09 s15',
    'c08 c08 c08 c06 c06 c06 c08 c08 c08',
].map((row) => row.split(' '));

function castleOf(map: ResortMap): Paint {
    const [cx, cz] = map.landmarks.castle;
    return (x, z) => {
        const name = CASTLE[Math.round(z - cz) + 2]?.[Math.round(x - cx) + 4];
        if (!name) return undefined;
        return { kind: name.startsWith('s') ? 'spire' : 'castle', height: Number(name.slice(1)) };
    };
}

// Whatever covers most of the square, so that a sliver of roof does not fill it.
function commonest(blocks: readonly (Block | undefined)[]): Block | undefined {
    const counts = new Map<Block | undefined, number>();
    for (const block of blocks) counts.set(block, (counts.get(block) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function squareOf(map: ResortMap): Paint {
    const [ground, buildings] = [groundOf(map), buildingsOf(map)];
    const [castle, peaks] = [castleOf(map), peaksOf(map)];
    const planted = new Map<string, number>();
    for (let i = 0; i < map.trees.length; i += 2) {
        const [x = 0, z = 0] = [map.trees[i], map.trees[i + 1]];
        const square = `${Math.floor(x)},${Math.floor(z)}`;
        planted.set(square, (planted.get(square) ?? 0) + 1);
    }
    return (x, z) => {
        const landmark = castle(x, z) ?? peaks(x, z);
        if (landmark) return landmark;
        const points = SAMPLES.flatMap((dx) => SAMPLES.map((dz) => [x + dx, z + dz] as const));
        const over = (boxes: readonly Box[]) => {
            const near = boxes.filter((box) => touches(box, x, z));
            return commonest(points.map(([px, pz]) => blockAt(near, px, pz)));
        };
        const block = over(buildings) ?? over(ground);
        const hasTree = (planted.get(`${Math.floor(x)},${Math.floor(z)}`) ?? 0) >= GROVE;
        if (hasTree && block?.kind === 'grass') return { kind: 'tree', height: 3 };
        return block ?? (hasTree ? { kind: 'tree', height: 3 } : undefined);
    };
}

// Grass fills the gaps between two mapped squares of a row or a column, and the rest is open sky.
function filled(blocks: readonly (Block | undefined)[]): readonly Block[] {
    const isMapped = (column: number, row: number) =>
        column >= 0 && column < COLUMNS && blocks[row * COLUMNS + column] !== undefined;
    const steps = Array.from({ length: REACH }, (_, i) => i + 1);
    const isBetween = (column: number, row: number, dx: number, dz: number) =>
        [-1, 1].every((way) =>
            steps.some((step) => isMapped(column + dx * step * way, row + dz * step * way)),
        );
    return blocks.map((block, i) => {
        const [column, row] = [i % COLUMNS, Math.floor(i / COLUMNS)];
        if (block) return block;
        const isGap = isBetween(column, row, 1, 0) || isBetween(column, row, 0, 1);
        return isGap ? { kind: 'grass', height: 1 } : { kind: 'nothing', height: 0 };
    });
}

const fromCorner = (line: Flat): readonly number[] =>
    line.map((value, i) => Math.round((value - (i % 2 ? NORTH : WEST)) * 10) / 10);

const longest = (lines: readonly Flat[]): Flat =>
    lines.reduce((best, line) => (line.length > best.length ? line : best), []);

export function miniPark(map: ResortMap): MiniPark {
    const square = squareOf(map);
    const blocks = filled(
        Array.from({ length: COLUMNS * ROWS }, (_, i) =>
            square(WEST + (i % COLUMNS) + 0.5, NORTH + Math.floor(i / COLUMNS) + 0.5),
        ),
    );
    const id = RIDES.find(({ name }) => name === 'Pixar Pal-A-Round')?.id;
    const wheel = map.rides.find((ride) => ride.id === id);
    if (!wheel) throw new Error('Pixar Pal-A-Round is not on the map');
    const [x = 0, z = 0] = fromCorner([wheel.x, wheel.z]);
    return {
        columns: COLUMNS,
        rows: ROWS,
        kinds: blocks.map(({ kind }) => kind),
        heights: blocks.map(({ height }) => Math.min(height, 35)),
        railroad: fromCorner(map.railroad),
        monorail: fromCorner(longest(map.monorail)),
        // The Incredicoaster shares its line's outline with nothing else on the pier.
        coaster: fromCorner(map.coasters[0] ?? []),
        wheel: [x, z],
    };
}
