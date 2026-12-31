import { Color, Mesh, type Vector2 } from 'three';

import type { FenceKind, ResortMap } from '../map/types';
import type { Vec3 } from './astronomy';
import { litMaterial, type Uniforms } from './materials';
import { points } from './outline';
import { beside } from './streets';
import { createTriangleList, toGeometry, type TriangleList } from './triangle-list';
import { createZones, type Zone } from './zones';

interface Look {
    readonly height: number;
    readonly thick: number;
    readonly colour: string;
}

const LOOKS: Readonly<Record<FenceKind, Look>> = {
    wall: { height: 0.3, thick: 0.05, colour: '#b9ad98' },
    high: { height: 0.42, thick: 0.09, colour: '#b9ad98' },
    fence: { height: 0.28, thick: 0.03, colour: '#4d5f48' },
    hedge: { height: 0.2, thick: 0.13, colour: '#4a6b36' },
    rail: { height: 0.12, thick: 0.018, colour: '#5a4a3a' },
    low: { height: 0.07, thick: 0.045, colour: '#a89c8a' },
};
// Walls that keep guests out of sight of the backstage are painted to suit their land.
const WALLS: Readonly<Partial<Record<Zone, string>>> = {
    adventure: '#7a5f3c',
    orleans: '#a8685a',
    bayou: '#7a5c3e',
    frontier: '#8a6240',
    galaxy: '#a08c70',
    toon: '#c9a878',
    tomorrow: '#c4c8cc',
    buena: '#c8b48e',
    hollywood: '#c9b598',
    avengers: '#8f969b',
    cars: '#b98660',
    pier: '#d8d2c0',
    paradise: '#d2c4a4',
    grizzly: '#6f5a40',
    vineyard: '#c9ad85',
};
const SOLID: ReadonlySet<FenceKind> = new Set(['wall', 'high']);
const POST_GAP = 0.5;

// A strip that stands on a line between two heights, seen from both sides and above.
function addSlab(
    list: TriangleList,
    line: readonly Vector2[],
    [low, high]: readonly [number, number],
    thick: number,
    colour: Color,
): void {
    const [left, right] = [beside(line, -thick / 2), beside(line, thick / 2)];
    const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => {
        list.add([a, b, c], colour);
        list.add([a, c, d], colour);
    };
    line.slice(1).forEach((_, i) => {
        const [a, b, c, d] = [left[i], left[i + 1], right[i + 1], right[i]];
        if (!a || !b || !c || !d) return;
        quad([b.x, low, b.y], [a.x, low, a.y], [a.x, high, a.y], [b.x, high, b.y]);
        quad([d.x, low, d.y], [c.x, low, c.y], [c.x, high, c.y], [d.x, high, d.y]);
        quad([a.x, high, a.y], [d.x, high, d.y], [c.x, high, c.y], [b.x, high, b.y]);
    });
    for (const [at, other] of [
        [left[0], right[0]],
        [right.at(-1), left.at(-1)],
    ]) {
        if (!at || !other) continue;
        quad(
            [at.x, low, at.y],
            [other.x, low, other.y],
            [other.x, high, other.y],
            [at.x, high, at.y],
        );
    }
}

function addPosts(list: TriangleList, line: readonly Vector2[], look: Look, colour: Color): void {
    line.slice(1).forEach((to, i) => {
        const from = line[i];
        if (!from) return;
        const count = Math.max(1, Math.round(from.distanceTo(to) / POST_GAP));
        const ahead = to.clone().sub(from).normalize().multiplyScalar(look.thick);
        for (let step = i ? 1 : 0; step <= count; step++) {
            const at = from.clone().lerp(to, step / count);
            const post = [at.clone().sub(ahead), at.clone().add(ahead)];
            addSlab(list, post, [0, look.height + 0.012], look.thick * 1.6, colour);
        }
    });
}

// Walls, fences and railings, which mostly part the guests' side of the parks from the backstage.
export function createFences(map: ResortMap, uniforms: Uniforms): Mesh {
    const zones = createZones(map);
    const list = createTriangleList();
    for (const { kind, line: flat } of map.fences) {
        const line = points(flat);
        const middle = line[Math.floor(line.length / 2)];
        const look = LOOKS[kind];
        const zone = middle && zones.zoneAt(middle.x, middle.y);
        const colour = new Color((SOLID.has(kind) && zone && WALLS[zone]) || look.colour);
        if (kind === 'rail') {
            for (const share of [0.5, 1])
                addSlab(
                    list,
                    line,
                    [look.height * share - look.thick, look.height * share],
                    look.thick,
                    colour,
                );
            addPosts(list, line, look, colour);
            continue;
        }
        addSlab(list, line, [0, look.height], look.thick, colour);
        if (!SOLID.has(kind)) continue;
        const coping = colour.clone().multiplyScalar(0.72);
        addSlab(list, line, [look.height, look.height + 0.02], look.thick + 0.03, coping);
    }
    const mesh = new Mesh(
        toGeometry(list.build()),
        litMaterial(uniforms, { surface: 'plain', vertexColors: true }),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'fences';
    return mesh;
}
