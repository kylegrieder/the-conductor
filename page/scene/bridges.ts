import { Color, Mesh, Vector2 } from 'three';

import type { ResortMap } from '../map/types';
import { litMaterial, type Uniforms } from './materials';
import { contains, edgeDistance, extent, ring, segments, triangles, type Ring } from './outline';
import { createTriangleList, toGeometry, type TriangleList } from './triangle-list';

type Bridge = ResortMap['bridges'][number];
type Edge = readonly [from: Vector2, to: Vector2];

const DECK = 0.055;
const RAIL = 0.11;
const PIER_FROM = 30;
const LOOKS = {
    wood: { deck: '#a08462', rail: '#6f5338' },
    stone: { deck: '#a89f92', rail: '#c4b8a6' },
} as const;

type Boxed<Shape> = { readonly shape: Shape; readonly box: ReturnType<typeof extent> };
interface Ways {
    readonly paths: readonly Boxed<Edge>[];
    readonly plazas: readonly Boxed<Ring>[];
}
const boxed = <Shape extends Ring>(shape: Shape): Boxed<Shape> => ({ shape, box: extent(shape) });

export const waysOf = (map: Pick<ResortMap, 'paths' | 'plazas'>): Ways => ({
    paths: map.paths.flatMap(segments).map(boxed),
    plazas: map.plazas.map((outline) => boxed(ring(outline))),
});

// Only the ways that come near a bridge matter to it, and there are thousands of others.
function wayOver(ways: Ways, bridge: Ring) {
    const { x0, x1, z0, z1 } = extent(bridge);
    const near = ({ box }: Boxed<unknown>) =>
        box.x1 > x0 - 0.5 && box.x0 < x1 + 0.5 && box.z1 > z0 - 0.5 && box.z0 < z1 + 0.5;
    const paths = ways.paths.filter(near);
    const plazas = ways.plazas.filter(near);
    return ({ x, y }: Vector2): boolean =>
        paths.some(({ shape }) => edgeDistance(shape, x, y) < 0.16) ||
        plazas.some(({ shape }) => contains(shape, x, y));
}

// Sides with a rail: those that nobody walks across.
export function railsOf({ outline }: Bridge, ways: Ways): readonly Edge[] {
    const corners = ring(outline);
    const walked = wayOver(ways, corners);
    return corners.flatMap((from, i): Edge[] => {
        const to = corners[(i + 1) % corners.length] ?? from;
        const along = to.clone().sub(from);
        const out = new Vector2(along.y, -along.x).normalize().multiplyScalar(0.14);
        const middle = from.clone().lerp(to, 0.5);
        if (contains(corners, middle.x + out.x, middle.y + out.y)) out.negate();
        const count = Math.max(1, Math.round(along.length() / 0.35));
        return Array.from({ length: count }, (_, j): Edge => [
            from.clone().lerp(to, j / count),
            from.clone().lerp(to, (j + 1) / count),
        ]).filter(([a, b]) => !walked(a.clone().lerp(b, 0.5).add(out)));
    });
}

function addSide(list: TriangleList, [a, b]: Edge, low: number, high: number, colour: Color) {
    list.add(
        [
            [a.x, low, a.y],
            [b.x, low, b.y],
            [b.x, high, b.y],
        ],
        colour,
    );
    list.add(
        [
            [a.x, low, a.y],
            [b.x, high, b.y],
            [a.x, high, a.y],
        ],
        colour,
    );
}

function addRail(list: TriangleList, [a, b]: Edge, colour: Color): void {
    const side = b.clone().sub(a);
    side.set(-side.y, side.x).normalize().multiplyScalar(0.022);
    const [near, far]: [Edge, Edge] = [
        [a.clone().add(side), b.clone().add(side)],
        [b.clone().sub(side), a.clone().sub(side)],
    ];
    const top = DECK + RAIL;
    addSide(list, near, DECK, top, colour);
    addSide(list, far, DECK, top, colour);
    const [[p, q], [r, s]] = [near, far];
    list.add(
        [
            [p.x, top, p.y],
            [q.x, top, q.y],
            [r.x, top, r.y],
        ],
        colour,
    );
    list.add(
        [
            [p.x, top, p.y],
            [r.x, top, r.y],
            [s.x, top, s.y],
        ],
        colour,
    );
}

export function createBridges(map: ResortMap, uniforms: Uniforms): Mesh {
    const list = createTriangleList();
    const ways = waysOf(map);
    for (const bridge of map.bridges) {
        if (bridge.kind === 'timber') continue;
        const corners = ring(bridge.outline);
        const { deck, rail } = LOOKS[bridge.kind];
        const [floor, side] = [new Color(deck), new Color(deck).multiplyScalar(0.7)];
        // The seaside pier's railings are painted white.
        const onPier = (corners[0]?.y ?? 0) > PIER_FROM && bridge.kind === 'wood';
        const paint = new Color(onPier ? '#f2efe6' : rail);
        for (const [a, b, c] of triangles(corners)) {
            const flat = [a, b, c].map(({ x, y }) => [x, DECK, y] as const);
            const [p, q, r] = flat;
            const up = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) > 0;
            if (p && q && r) list.add(up ? [p, q, r] : [p, r, q], floor);
        }
        corners.forEach((from, i) => {
            addSide(list, [from, corners[(i + 1) % corners.length] ?? from], -0.02, DECK, side);
        });
        railsOf(bridge, ways).forEach((edge) => addRail(list, edge, paint));
    }
    const mesh = new Mesh(
        toGeometry(list.build()),
        litMaterial(uniforms, { surface: 'plain', vertexColors: true }),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}
