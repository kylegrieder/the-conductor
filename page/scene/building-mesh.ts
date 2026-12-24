import { Color, Vector2 } from 'three';

import type { BuildingStyle, ResortMap } from '../map/types';
import { ring, ringArea, ringCentre, triangles, type Ring } from './outline';
import { between, pick, type Random } from './random';
import { createTriangleList, type Mesh3, type TriangleList, type WallPoint } from './triangle-list';
import { createZones, type Zone } from './zones';

type Palette = readonly [string, ...string[]];

// Real heights look flat from above, so everything is drawn a quarter taller.
export const HEIGHT_SCALE = 1.25;
const TOO_BIG_FOR_THEMING = 22;
const TIMBER: { readonly walls: Palette; readonly roofs: Palette } = {
    walls: ['#75563d'],
    roofs: ['#4f6350'],
};

const STONE: Palette = ['#a08e78', '#94836e', '#ab9a82'];
const CANOPY_POSTS: Palette = ['#8a7a68'];
// The share of a canopy's height that is open underneath.
const OPEN_BELOW = 0.74;

const WALLS: Readonly<Record<Zone, Palette>> = {
    fantasy: ['#d9c3a6', '#c7afa0', '#e3d3bd', '#b99fa8'],
    tomorrow: ['#e6ebee', '#cdd9e1', '#dde3e8'],
    adventure: ['#ddcba6', '#c99f86', '#b4bfa2', '#e6dcc4'],
    frontier: ['#bd8d64', '#a6744f', '#d3ab7b'],
    galaxy: ['#b9a88e', '#a99b87'],
    toon: ['#f2c65e', '#ea8d6c', '#8fc9cb', '#f3e5bd'],
    bayou: ['#9b7b59', '#876a4d'],
    street: ['#dbb98f', '#cd9280', '#eadcbc', '#aebc9f'],
    plain: ['#d8d3c7', '#cbc8bf', '#ddd8cd'],
};
const ROOFS: Readonly<Record<Zone, Palette>> = {
    fantasy: ['#4d6590', '#7b4f5c', '#5c7a72'],
    tomorrow: ['#eef1f3', '#a7bbcb'],
    adventure: ['#83735a', '#67574a', '#76846f'],
    frontier: ['#77503a', '#8c674b'],
    galaxy: ['#988d7f', '#877f74'],
    toon: ['#c9473d', '#3e8da6', '#dfa03c'],
    bayou: ['#5b503f', '#66674a'],
    street: ['#666a75', '#7b5a50', '#55706a'],
    plain: ['#d2cec5', '#bfbcb4'],
};

function shade(random: Random, colour: string, spread = 0.07): Color {
    return new Color(colour).multiplyScalar(1 + between(random, -spread, spread));
}

function insideLandmark(map: ResortMap, { x, y }: Vector2): boolean {
    return Object.values(map.landmarks).some(
        ([cx, cz, halfWidth, halfDepth]) =>
            ((x - cx) / halfWidth) ** 2 + ((y - cz) / halfDepth) ** 2 < 1,
    );
}

function hasInnerCorner(corners: Ring): boolean {
    return corners.some((a, i) => {
        const b = corners[(i + 1) % corners.length] ?? a;
        const c = corners[(i + 2) % corners.length] ?? a;
        return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) < -0.04;
    });
}

const hasSlopedRoof = (corners: Ring) => !hasInnerCorner(corners) && ringArea(corners) < 9;

interface Slope {
    readonly from: number;
    readonly rise: number;
    readonly inset: number;
    readonly roughness?: number;
}

// Joins an outline to a smaller copy of itself higher up, and returns that copy.
function addSlope(list: TriangleList, corners: Ring, slope: Slope, colour: Color, random: Random) {
    const { from, rise, inset, roughness = 0 } = slope;
    const centre = ringCentre(corners);
    const rough = () => between(random, -roughness, roughness);
    const top = corners.map((corner) => ({
        at: centre.clone().lerp(corner, inset).add(new Vector2(rough(), rough())),
        height: from + rise * (1 + rough() * 2),
    }));
    corners.forEach((a, i) => {
        const next = (i + 1) % corners.length;
        const [b, topA, topB] = [corners[next], top[i], top[next]];
        if (!b || !topA || !topB) return;
        const low = [a.x, from, a.y] as const;
        const highA = [topA.at.x, topA.height, topA.at.y] as const;
        const highB = [topB.at.x, topB.height, topB.at.y] as const;
        list.add([low, [b.x, from, b.y], highB], colour);
        list.add([low, highB, highA], colour);
    });
    return top.map(({ at }) => at);
}

function addLid(
    list: TriangleList,
    corners: Ring,
    height: number,
    colour: Color,
    holes: readonly Ring[] = [],
): void {
    for (const [a, b, c] of triangles(corners, holes)) {
        list.add(
            [
                [a.x, height, a.y],
                [b.x, height, b.y],
                [c.x, height, c.y],
            ],
            colour,
        );
    }
}

interface Walls {
    readonly from?: number;
    readonly height: number;
    readonly colour: Color;
    readonly seed: number;
    readonly windows: boolean;
}

function mayHaveWindows(corners: Ring, height: number): boolean {
    const size = ringArea(corners);
    return (size < TOO_BIG_FOR_THEMING || height > 3.4) && size > 0.4;
}

function addWalls(list: TriangleList, corners: Ring, walls: Walls): void {
    const { from = 0, height, colour, seed } = walls;
    let along = 0;
    corners.forEach((a, i) => {
        const b = corners[(i + 1) % corners.length] ?? a;
        const length = a.distanceTo(b);
        const windows = walls.windows && length > 0.5 ? 1 : 0;
        const start: WallPoint = [along, windows, seed];
        const end: WallPoint = [along + length, windows, seed];
        along += length;
        const [low, high] = [
            [a.x, from, a.y],
            [b.x, height, b.y],
        ] as const;
        list.add([low, [b.x, from, b.y], high], colour, [start, end, end]);
        list.add([low, high, [a.x, height, a.y]], colour, [start, end, start]);
    });
}

function addPosts(list: TriangleList, corners: Ring, height: number, colour: Color): void {
    const pieces = triangles(corners);
    const every = Math.ceil(corners.length / 8);
    for (const corner of corners.filter((_, i) => i % every === 0)) {
        const piece = pieces.find((triangle) => triangle.includes(corner));
        if (!piece) continue;
        // The middle of a triangle is always under the roof, even where the outline bends inwards.
        const { x, y } = corner.clone().lerp(ringCentre(piece), 0.15);
        const post = ring(
            [-1, -1, 1, -1, 1, 1, -1, 1].map((side, i) => (i % 2 ? y : x) + side * 0.025),
        );
        addWalls(list, post, { height, colour, seed: 0, windows: false });
    }
}

function addRock(list: TriangleList, outline: Ring, random: Random): void {
    const size = Math.sqrt(ringArea(outline));
    const height = Math.min(3.2, Math.max(0.18, size * 0.95)) * HEIGHT_SCALE;
    const { x, y: z } = ringCentre(outline);
    const [carsLand, galaxysEdge] = [z > 34, z < -52 && x < -6];
    const palette: Palette = carsLand
        ? ['#c4713d', '#d28450', '#b5632f']
        : galaxysEdge
          ? ['#a3937b', '#8f826f']
          : ['#9a8568', '#a8927a'];
    const colour = pick(random, palette);
    const roughness = Math.min(0.12, height * 0.06);
    let corners = outline;
    let from = 0;
    for (const [share, inset] of [
        [0.5, 0.86],
        [0.32, 0.72],
        [0.18, 0.42],
    ] as const) {
        const slope = { from, rise: height * share, inset, roughness };
        corners = addSlope(list, corners, slope, shade(random, colour, 0.12), random);
        from += height * share;
    }
    addLid(list, corners, from, shade(random, colour));
}

function paletteFor(style: BuildingStyle | undefined, zone: Zone) {
    if (style === 'timber') return TIMBER;
    return style === 'stone'
        ? { walls: STONE, roofs: STONE }
        : { walls: WALLS[zone], roofs: ROOFS[zone] };
}

export function buildingMesh(map: ResortMap, random: Random): Mesh3 {
    const list = createTriangleList();
    const zones = createZones(map);
    for (const building of map.buildings) {
        const corners = ring(building.outline);
        const centre = ringCentre(corners);
        if (insideLandmark(map, centre)) continue;
        const size = ringArea(corners);
        const zone = size > TOO_BIG_FOR_THEMING ? 'plain' : zones.zoneAt(centre.x, centre.y);
        const height = building.height * HEIGHT_SCALE;
        const { style } = building;
        const palettes = paletteFor(style, zone);
        const colour = shade(random, pick(random, palettes.walls));
        const roof = shade(random, pick(random, palettes.roofs));
        const courtyards = (building.holes ?? []).map((hole) => ring(hole).reverse());
        const windows = style ? style === 'timber' : mayHaveWindows(corners, height);
        const from = style === 'canopy' ? height * OPEN_BELOW : 0;
        const walls = { from, height, colour, seed: random() * 50, windows };
        if (from > 0) addPosts(list, corners, from, new Color(CANOPY_POSTS[0]));
        [corners, ...courtyards].forEach((edge) => addWalls(list, edge, walls));
        if (courtyards.length > 0 || !hasSlopedRoof(corners)) {
            addLid(list, corners, height, roof, courtyards);
            continue;
        }
        const rise = Math.min(0.62, 0.18 + Math.sqrt(size) * 0.17);
        const inset = corners.length < 5 && size < 1.5 ? 0.05 : 0.38;
        const top = addSlope(list, corners, { from: height, rise, inset }, roof, random);
        addLid(list, top, height + rise, roof);
    }
    map.rocks.forEach((outline) => addRock(list, ring(outline), random));
    return list.build();
}

export interface Box {
    readonly at: readonly [x: number, y: number, z: number];
    readonly size: readonly [width: number, height: number, depth: number];
}

// Air conditioners and vents, so the big show buildings do not look like blank slabs.
export function roofUnits(map: ResortMap, random: Random): readonly Box[] {
    return map.buildings.flatMap(({ height, outline, holes = [], style }) => {
        if (style === 'canopy') return [];
        const corners = ring(outline);
        const size = ringArea(corners);
        if (size <= 5 || hasSlopedRoof(corners) || insideLandmark(map, ringCentre(corners))) {
            return [];
        }
        const [first, ...rest] = triangles(corners, holes.map(ring));
        if (!first) return [];
        return Array.from({ length: Math.ceil(Math.min(16, size / 3.5)) }, (): Box => {
            const [a, b, c] = pick(random, [first, ...rest]);
            const [r, s] = [random(), random()];
            const [u, v] = r + s > 1 ? [1 - r, 1 - s] : [r, s];
            const x = a.x + (b.x - a.x) * u + (c.x - a.x) * v;
            const z = a.y + (b.y - a.y) * u + (c.y - a.y) * v;
            const width = () => between(random, 0.16, 0.5);
            return {
                at: [x, height * HEIGHT_SCALE, z],
                size: [width(), between(random, 0.08, 0.22), width()],
            };
        });
    });
}
