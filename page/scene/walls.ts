import { Color, Vector2 } from 'three';

import { WALL, type Kit } from './architecture';
import { contains, type Ring } from './outline';
import { between, pick, type Random } from './random';
import type { Exposed } from './repeated-walls';
import { addRoof, shade } from './roofs';
import type { TriangleList, WallPoint } from './triangle-list';

export interface Walls {
    readonly from?: number;
    readonly height: number;
    readonly colour: Color;
    readonly seed: number;
    readonly pattern: number;
    // Which stretches of a wall no other building already draws.
    readonly exposed?: Exposed;
}

// Too short to hold a window without cutting it in half.
const SHORTEST_PATTERNED = 0.45;
const CORNICE = 0.07;

function addWall(list: TriangleList, a: Vector2, b: Vector2, along: number, walls: Walls): void {
    const { from = 0, height, colour, seed } = walls;
    const length = a.distanceTo(b);
    const pattern = length > SHORTEST_PATTERNED ? walls.pattern : WALL.bare;
    const start: WallPoint = [along, pattern, seed];
    const end: WallPoint = [along + length, pattern, seed];
    const low = [a.x, from, a.y] as const;
    const high = [b.x, height, b.y] as const;
    list.add([low, [b.x, from, b.y], high], colour, [start, end, end]);
    list.add([low, high, [a.x, height, a.y]], colour, [start, end, start]);
}

function forEachEdge(corners: Ring, draw: (a: Vector2, b: Vector2) => void): void {
    corners.forEach((a, i) => draw(a, corners[(i + 1) % corners.length] ?? a));
}

export function addWalls(list: TriangleList, corners: Ring, walls: Walls): void {
    let along = 0;
    forEachEdge(corners, (a, b) => {
        for (const [from, to] of walls.exposed?.(a, b) ?? [[a, b]])
            addWall(list, from, to, along + a.distanceTo(from), walls);
        along += a.distanceTo(b);
    });
}

// A ledge along the top of a wall, standing out far enough to catch the sun.
function addCornice(list: TriangleList, a: Vector2, b: Vector2, top: number, colour: Color): void {
    const out = b.clone().sub(a).normalize().multiplyScalar(0.05);
    const [x, z] = [out.y, -out.x];
    const at = ({ x: px, y: pz }: Vector2, height: number, share: number) =>
        [px + x * share, height, pz + z * share] as const;
    list.add([at(a, top - CORNICE, 1), at(b, top - CORNICE, 1), at(b, top, 1)], colour);
    list.add([at(a, top - CORNICE, 1), at(b, top, 1), at(a, top, 1)], colour);
    list.add([at(a, top, 1), at(b, top, 1), at(b, top, 0)], colour);
    list.add([at(a, top, 1), at(b, top, 0), at(a, top, 0)], colour);
}

const ROOF_DEPTH = 0.85;

// Roofs one front of a rambling block, if the block is deep enough there to hold it.
function addFrontRoof(
    list: TriangleList,
    corners: Ring,
    [a, b]: readonly [Vector2, Vector2],
    { height, colour }: Walls,
    kit: Kit,
    random: Random,
): void {
    const back = b.clone().sub(a).normalize().multiplyScalar(ROOF_DEPTH);
    const [c, d] = [b, a].map(({ x, y }) => new Vector2(x - back.y, y + back.x));
    if (!c || !d) return;
    const corner = a.clone().lerp(b, 0.5).lerp(c.clone().lerp(d, 0.5), 0.98);
    const fits = [c.clone().lerp(corner, 0.1), d.clone().lerp(corner, 0.1), corner];
    if (!fits.every(({ x, y }) => contains(corners, x, y))) return;
    const roof = kit.roof === 'gable' ? 'hip' : kit.roof;
    const plan = { roof: random() < 0.5 ? kit.roof : roof, pitch: kit.pitch, from: height };
    const paint = shade(random, pick(random, kit.roofs));
    addRoof(list, [a, b, c, d], { ...plan, colour: paint, wall: colour }, random);
}

// Splits each long wall into separate fronts, the way a themed street hides one big building.
export function addFronts(
    list: TriangleList,
    corners: Ring,
    walls: Walls,
    kit: Kit,
    roofed: boolean,
    random: Random,
): void {
    const { width, parapet } = kit.fronts ?? { width: Infinity, parapet: 0 };
    const trim = new Color(kit.trim);
    let along = 0;
    forEachEdge(corners, (a, b) => {
        const length = a.distanceTo(b);
        const count = Math.max(1, Math.round(length / width));
        for (let i = 0; i < count; i++) {
            const [from, to] = [a.clone().lerp(b, i / count), a.clone().lerp(b, (i + 1) / count)];
            const alone = count === 1;
            const colour = alone ? walls.colour : shade(random, pick(random, kit.walls));
            const height = walls.height + (alone ? 0.03 : between(random, 0.02, parapet));
            const seed = alone ? walls.seed : Math.floor(random() * 50);
            for (const [c, d] of walls.exposed?.(from, to) ?? [[from, to]]) {
                addWall(list, c, d, along + from.distanceTo(c), { ...walls, height, colour, seed });
                if (length > SHORTEST_PATTERNED) addCornice(list, c, d, height, trim);
            }
            if (roofed) addFrontRoof(list, corners, [from, to], { ...walls, colour }, kit, random);
            along += length / count;
        }
    });
}
