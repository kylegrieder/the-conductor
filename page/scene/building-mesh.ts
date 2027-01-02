import { Color, type Vector2 } from 'three';

import type { ResortMap } from '../map/types';
import { kitFor, KITS, WALL, type Kit, type Palette } from './architecture';
import { mesaTriangles, type Hill } from './mesa-mesh';
import { edgeDistance, extent, ring, ringArea, ringCentre, triangles, type Ring } from './outline';
import { between, createRandom, pick, type Random } from './random';
import { isRedrawn, withoutBarns } from './redrawn';
import { exposedWalls, type Exposed } from './repeated-walls';
import { addLid, addRoof, addSlope, hasSlopedRoof, shade } from './roofs';
import { SHOP_DEPTH } from './storefronts';
import { createTriangleList, type Mesh3, type TriangleList } from './triangle-list';
import { addFronts, addWalls } from './walls';
import { createZones, type Zone } from './zones';

// Real heights look flat from above, so everything is drawn a quarter taller.
export const HEIGHT_SCALE = 1.25;
const CANOPY_POST = '#8a7a68';
// The share of a canopy's height that is open underneath.
const OPEN_BELOW = 0.74;
const SMALLEST_WITH_WINDOWS = 0.4;
const TAR = '#8d877d';

function insideLandmark(map: ResortMap, { x, y }: Vector2): boolean {
    return Object.values(map.landmarks).some(
        ([cx, cz, halfWidth, halfDepth]) =>
            ((x - cx) / halfWidth) ** 2 + ((y - cz) / halfDepth) ** 2 < 1,
    );
}

const isOpenBelow = (style: Building['style']) =>
    style === 'canopy' || style === 'tent' || style === 'turnstiles';

export const POST = 0.025;

// Where the posts of a canopy stand.
export function postSpots(corners: Ring): readonly Vector2[] {
    const pieces = triangles(corners);
    const every = Math.ceil(corners.length / 8);
    return corners
        .filter((_, i) => i % every === 0)
        .flatMap((corner) => {
            const piece = pieces.find((triangle) => triangle.includes(corner));
            // The middle of a triangle is always under the roof, even where the outline bends inwards.
            return piece ? [corner.clone().lerp(ringCentre(piece), 0.15)] : [];
        });
}

function addPosts(list: TriangleList, corners: Ring, height: number, colour: Color): void {
    for (const { x, y } of postSpots(corners)) {
        const post = ring(
            [-1, -1, 1, -1, 1, 1, -1, 1].map((side, i) => (i % 2 ? y : x) + side * POST),
        );
        addWalls(list, post, { height, colour, seed: 0, pattern: WALL.bare });
    }
}

const ROCKS: Readonly<Partial<Record<Zone, Palette>>> = {
    cars: ['#c4713d', '#d28450', '#b5632f'],
    frontier: ['#c4ae92', '#b9a084', '#cbb89f'],
    galaxy: ['#8f7f6a', '#7d6f5e', '#a3917a'],
};
// Rock areas this big are hills, which one smooth boulder would not suit.
const SMALLEST_HILL = 5;
const HILLS: Readonly<Partial<Record<Zone, Hill['kind']>>> = {
    grizzly: 'granite',
    galaxy: 'badlands',
    frontier: 'riverbank',
};
const PLAIN_ROCK: Palette = ['#9a8568', '#a8927a'];

function addRock(list: TriangleList, outline: Ring, zone: Zone, random: Random): void {
    const size = Math.sqrt(ringArea(outline));
    const height = Math.min(3.2, Math.max(0.18, size * 0.95)) * HEIGHT_SCALE;
    const colour = pick(random, ROCKS[zone] ?? PLAIN_ROCK);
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

type Building = ResortMap['buildings'][number];

const heightOf = ({ height }: Pick<Building, 'height'>, { tallest = Infinity }: Kit): number =>
    Math.min(height, tallest) * HEIGHT_SCALE;

// Each building has its own dice, so changing one never repaints the rest of the park.
function diceFor({ outline: [x = 0, z = 0] }: Building): Random {
    const dice = createRandom(Math.round((x + 100) * 10) * 4096 + Math.round((z + 100) * 10));
    // The first throw barely differs between neighbours.
    dice();
    return dice;
}

function addCanopy(list: TriangleList, { corners, height, kit }: Standing, random: Random): void {
    const from = height * OPEN_BELOW;
    const colour = shade(random, kit.trim);
    addPosts(list, corners, from, new Color(CANOPY_POST));
    addWalls(list, corners, { from, height, colour, seed: 0, pattern: WALL.bare });
    const roof = shade(random, pick(random, kit.roofs));
    if (!hasSlopedRoof(corners)) return addLid(list, corners, height, roof);
    const { pitch } = kit;
    addRoof(list, corners, { roof: 'hip', pitch, from: height, colour: roof, wall: roof }, random);
}

// Stars are mapped at the height of the masts, but are painted on the cloth below.
function addStar(list: TriangleList, { outline, height }: Building): void {
    addLid(list, ring(outline), height * HEIGHT_SCALE * 0.82, new Color('#4f9bd0'));
}

function addBuilding(
    list: TriangleList,
    { building, corners, height, kit: land, exposed }: Standing & { readonly exposed: Exposed },
    random: Random,
): void {
    const size = ringArea(corners);
    // A block behind shopfronts is meant to be plain, so its own colours stand.
    const kit = size > land.largest && land.largest > 0 ? KITS.plain : land;
    const colour = shade(random, pick(random, kit.walls));
    const roof = shade(random, pick(random, kit.roofs));
    const pattern = size > SMALLEST_WITH_WINDOWS ? kit.pattern : WALL.bare;
    const walls = { height, colour, seed: Math.floor(random() * 50), pattern, exposed };
    const rambling = !hasSlopedRoof(corners);
    const roofed = rambling && kit.roof !== 'flat';
    if (kit.fronts && size > SMALLEST_WITH_WINDOWS) {
        addFronts(list, corners, walls, kit, roofed, random);
    } else addWalls(list, corners, walls);
    const courtyards = (building.holes ?? []).map((hole) => ring(hole).reverse());
    courtyards.forEach((edge) => addWalls(list, edge, walls));
    if (courtyards.length > 0 || kit.roof === 'flat' || rambling) {
        const lid = roofed ? roof.lerp(new Color(TAR), 0.7) : roof;
        return addLid(list, corners, height, lid, courtyards);
    }
    const plan = { roof: kit.roof, pitch: kit.pitch, from: height, colour: roof, wall: colour };
    addRoof(list, corners, plan, random);
}

interface Standing {
    readonly building: Building;
    readonly corners: Ring;
    readonly height: number;
    readonly kit: Kit;
}

const THIN = 0.006;

// Lowers each roof a little for every other at the same height that it may cross, or both would flicker.
function stacked(all: readonly Standing[]): readonly Standing[] {
    const boxes = all.map(({ corners }) => extent(corners));
    return all.map((each, i) => {
        const { x0 = 0, x1 = 0, z0 = 0, z1 = 0 } = boxes[i] ?? {};
        const level = all.slice(0, i).filter(({ height }, j) => {
            const box = boxes[j];
            return (
                height === each.height &&
                box !== undefined &&
                box.x0 < x1 &&
                box.x1 > x0 &&
                box.z0 < z1 &&
                box.z1 > z0
            );
        });
        return level.length ? { ...each, height: each.height - level.length * THIN } : each;
    });
}

// The buildings that no model stands in for.
function standing(map: ResortMap, zoneAt: ReturnType<typeof createZones>['zoneAt']): Standing[] {
    return map.buildings.flatMap((mapped) => {
        const building = { ...mapped, outline: withoutBarns(mapped.outline) };
        const { outline, style } = building;
        if (style === 'drawn' || isRedrawn(outline)) return [];
        const corners = ring(outline);
        const centre = ringCentre(corners);
        if (insideLandmark(map, centre) && style !== 'spaceport') return [];
        const kit = kitFor(style, zoneAt(centre.x, centre.y));
        const height = isOpenBelow(style)
            ? building.height * HEIGHT_SCALE
            : heightOf(building, kit);
        return [{ building, corners, height, kit }];
    });
}

export function buildingMesh(map: ResortMap, random: Random): Mesh3 {
    const list = createTriangleList();
    const { zoneAt } = createZones(map);
    const all = stacked(standing(map, zoneAt));
    const exposed = exposedWalls(
        all.filter(({ building: { style } }) => style !== 'star' && !isOpenBelow(style)),
    );
    for (const each of all) {
        const { building } = each;
        const dice = diceFor(building);
        if (building.style === 'star') addStar(list, building);
        else if (isOpenBelow(building.style)) addCanopy(list, each, dice);
        else addBuilding(list, { ...each, exposed: exposed(each) }, dice);
    }
    const hills: Hill[] = [...map.mesas];
    for (const outline of map.rocks) {
        const corners = ring(outline);
        const { x, y } = ringCentre(corners);
        const zone = zoneAt(x, y);
        const kind = HILLS[zone];
        if (kind && ringArea(corners) > SMALLEST_HILL)
            hills.push({ kind, height: kind === 'riverbank' ? 0.45 : 1.5, outline });
        else addRock(list, corners, zone, random);
    }
    for (const mesa of hills) {
        mesaTriangles(mesa, random).forEach(({ points, colour }) => list.add(points, colour));
    }
    return list.build();
}

export interface Box {
    readonly at: readonly [x: number, y: number, z: number];
    readonly size: readonly [width: number, height: number, depth: number];
}

// Halls whose roofs are drawn as the aerial photograph shows them.
const SURVEYED: ReadonlySet<string> = new Set(['sagehall', 'whitehall', 'greenhall', 'tealhall']);

// Air conditioners and vents, so the big show buildings do not look like blank slabs.
export function roofUnits(map: ResortMap, random: Random): readonly Box[] {
    const { zoneAt } = createZones(map);
    return map.buildings.flatMap(({ height, outline, holes = [], style }) => {
        const corners = ring(outline);
        const size = ringArea(corners);
        const centre = ringCentre(corners);
        const zone = zoneAt(centre.x, centre.y);
        const kit = kitFor(style, zone);
        const themed = zone !== 'plain' && size <= kit.largest;
        if (isOpenBelow(style) || style === 'star' || themed) return [];
        if (size <= 5 || hasSlopedRoof(corners) || insideLandmark(map, centre)) return [];
        const [first, ...rest] = triangles(corners, holes.map(ring));
        if (!first) return [];
        const units = Array.from({ length: Math.ceil(Math.min(16, size / 3.5)) }, (): Box => {
            const [a, b, c] = pick(random, [first, ...rest]);
            const [r, s] = [random(), random()];
            const [u, v] = r + s > 1 ? [1 - r, 1 - s] : [r, s];
            const x = a.x + (b.x - a.x) * u + (c.x - a.x) * v;
            const z = a.y + (b.y - a.y) * u + (c.y - a.y) * v;
            const width = () => between(random, 0.16, 0.5);
            return {
                at: [x, heightOf({ height }, kit), z],
                size: [width(), between(random, 0.08, 0.22), width()],
            };
        });
        // Its dice are thrown all the same, or everything planted afterwards would move.
        if (style === 'drawn' || SURVEYED.has(style ?? '')) return [];
        if (style !== 'backlot' && style !== 'backstage') return units;
        return units.filter(({ at, size: [width, , depth] }) => {
            return edgeDistance(corners, at[0], at[2]) > SHOP_DEPTH + Math.max(width, depth) / 2;
        });
    });
}
