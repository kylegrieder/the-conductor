import { Box3, BufferGeometry, Color, InstancedMesh, Mesh, Vector3, type Object3D } from 'three';

import type { Point } from '../timber';

// Part of the park, by its lowest and highest corners.
export type Region = readonly [low: Point, high: Point];
export type Corners = readonly [a: Vector3, b: Vector3, c: Vector3];
export type Tile = Corners & { readonly tint: Color };

const boxOf = ([low, high]: Region) => new Box3(new Vector3(...low), new Vector3(...high));

// Where snow would settle in a region: on its upward faces, or on either kind for the map's own
// roofs, which are wound the other way.
export function roofsIn(
    sources: readonly Object3D[],
    region: Region,
    steepest = 0.24,
    faces: 'up' | 'either' = 'up',
): Tile[] {
    const box = boxOf(region);
    const found: Tile[] = [];
    const bounds = new Box3();
    const visit = (part: Object3D) => {
        if (!(part instanceof Mesh) || part instanceof InstancedMesh) return;
        const geometry: BufferGeometry = part.geometry;
        const { index } = geometry;
        const [position, normal, colour] = ['position', 'normal', 'color'].map((name) =>
            geometry.getAttribute(name),
        );
        if (!position || !normal) return;
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        if (!geometry.boundingBox) return;
        part.updateWorldMatrix(true, false);
        if (!bounds.copy(geometry.boundingBox).applyMatrix4(part.matrixWorld).intersectsBox(box))
            return;
        const count = index?.count ?? position.count;
        const corner = (i: number) => (index ? index.getX(i) : i);
        const place = new Vector3();
        for (let i = 0; i < count; i += 3) {
            const up = normal.getY(corner(i));
            if ((faces === 'either' ? Math.abs(up) : up) < steepest) continue;
            place.fromBufferAttribute(position, corner(i)).applyMatrix4(part.matrixWorld);
            if (!box.containsPoint(place)) continue;
            const at = (j: number) =>
                new Vector3()
                    .fromBufferAttribute(position, corner(i + j))
                    .applyMatrix4(part.matrixWorld);
            const corners: Corners = [at(0), at(1), at(2)];
            const tint = new Color();
            if (colour) tint.fromBufferAttribute(colour, corner(i));
            found.push(Object.assign(corners, { tint }));
        }
    };
    sources.forEach((source) => source.traverse(visit));
    return found;
}

export type Edge = readonly [from: Vector3, to: Vector3];
const nameOf = ({ x, y, z }: Vector3) =>
    `${Math.round(x * 200)},${Math.round(y * 200)},${Math.round(z * 200)}`;

// The level edges round the outside of some roofs, which are their eaves and parapets.
export function eavesOf(roofs: readonly Corners[], shortest = 0.03): Edge[] {
    const edges = new Map<string, { edge: Edge; times: number }>();
    for (const [a, b, c] of roofs) {
        for (const edge of [
            [a, b],
            [b, c],
            [c, a],
        ] as const) {
            const key = edge.map(nameOf).sort().join(' ');
            const known = edges.get(key);
            if (known) known.times++;
            else edges.set(key, { edge, times: 1 });
        }
    }
    return [...edges.values()]
        .filter(({ times, edge: [from, to] }) => {
            const long = from.distanceTo(to);
            return times === 1 && long > shortest && Math.abs(to.y - from.y) < long * 0.2;
        })
        .map(({ edge }) => edge);
}

// Places along some edges at an even gap, carried over from one edge to the next.
export function alongEdges(edges: readonly Edge[], gap: number): Vector3[] {
    const found: Vector3[] = [];
    let left = gap / 2;
    for (const [from, to] of edges) {
        const long = from.distanceTo(to);
        for (; left < long; left += gap) found.push(from.clone().lerp(to, left / long));
        left -= long;
    }
    return found;
}
