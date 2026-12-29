import { Color, Mesh, Vector2, Vector3, type Object3D } from 'three';

interface Face {
    readonly corners: readonly [Vector3, Vector3, Vector3];
    readonly normal: Vector3;
    readonly offset: number;
    readonly colour: Color;
}
type Box = readonly [west: number, east: number, north: number, south: number];

const CELL = 1.5;
const [LEVEL, SAME_WAY, SMALLEST] = [0.0015, 0.9998, 0.0008];

function facesOf(model: Object3D, [west, east, north, south]: Box): Face[] {
    const found: Face[] = [];
    model.updateMatrixWorld(true);
    model.traverse((part) => {
        if (!(part instanceof Mesh)) return;
        const { index } = part.geometry;
        const [position, tint] = ['position', 'color'].map((name) =>
            part.geometry.getAttribute(name),
        );
        if (!position || !tint) return;
        for (let i = 0; i < (index?.count ?? position.count); i += 3) {
            const at = (j: number) => (index ? index.getX(i + j) : i + j);
            const corner = (j: number) =>
                new Vector3().fromBufferAttribute(position, at(j)).applyMatrix4(part.matrixWorld);
            const [a, b, c] = [corner(0), corner(1), corner(2)];
            if (a.x < west || a.x > east || a.z < north || a.z > south) continue;
            const normal = b.clone().sub(a).cross(c.clone().sub(a));
            if (normal.length() < SMALLEST) continue;
            normal.normalize();
            const colour = new Color().fromBufferAttribute(tint, at(0));
            found.push({ corners: [a, b, c], normal, offset: normal.dot(a), colour });
        }
    });
    return found;
}

function cellsOf({ corners }: Face): string[] {
    const range = (axis: 'x' | 'y' | 'z') => {
        const values = corners.map((corner) => corner[axis]);
        const [from, to] = [Math.min(...values), Math.max(...values)].map((n) =>
            Math.floor(n / CELL),
        );
        return Array.from({ length: (to ?? 0) - (from ?? 0) + 1 }, (_, i) => (from ?? 0) + i);
    };
    return range('x').flatMap((x) =>
        range('y').flatMap((y) => range('z').map((z) => `${x},${y},${z}`)),
    );
}

const side = (from: Vector2, to: Vector2, at: Vector2) =>
    (to.x - from.x) * (at.y - from.y) - (to.y - from.y) * (at.x - from.x);

// What is left of one triangle after cutting it along the edges of another.
function overlap(one: readonly Vector2[], two: readonly Vector2[]): readonly Vector2[] {
    return two.reduce((left: readonly Vector2[], from, i) => {
        const to = two[(i + 1) % two.length] ?? from;
        return left.flatMap((a, j) => {
            const b = left[(j + 1) % left.length] ?? a;
            const [near, far] = [side(from, to, a), side(from, to, b)];
            const kept = near >= 0 ? [a] : [];
            return near * far < 0 ? [...kept, a.clone().lerp(b, near / (near - far))] : kept;
        });
    }, one);
}

const areaOf = (corners: readonly Vector2[]) =>
    Math.abs(
        corners.reduce((sum, a, i) => sum + a.cross(corners[(i + 1) % corners.length] ?? a), 0),
    ) / 2;

// How much of two faces that look the same way lies in one plane, where they would flicker.
function shared(one: Face, two: Face): number {
    const { normal, offset, colour } = one;
    if (normal.dot(two.normal) < SAME_WAY) return 0;
    if (two.corners.some((corner) => Math.abs(normal.dot(corner) - offset) > LEVEL)) return 0;
    const { r, g, b } = two.colour;
    if (Math.abs(colour.r - r) + Math.abs(colour.g - g) + Math.abs(colour.b - b) < 0.02) return 0;
    const along = new Vector3(0, 1, 0);
    if (Math.abs(normal.y) > 0.9) along.set(1, 0, 0);
    const across = along.cross(normal).normalize();
    const up = normal.clone().cross(across);
    const flat = ({ corners }: Face) =>
        corners.map((corner) => new Vector2(corner.dot(across), corner.dot(up)));
    return areaOf(overlap(flat(one), flat(two)));
}

// Where faces of two colours share a plane, above the ground and in some part of the park.
export function coplanar(models: readonly Object3D[], within: Box): readonly string[] {
    const filed = new Map<string, Face[]>();
    for (const face of models.flatMap((model) => facesOf(model, within))) {
        for (const name of cellsOf(face)) filed.set(name, [...(filed.get(name) ?? []), face]);
    }
    const found = new Set<string>();
    for (const faces of filed.values()) {
        faces.forEach((one, i) => {
            for (const two of faces.slice(i + 1)) {
                if (shared(one, two) < SMALLEST) continue;
                const middle = one.corners[0].clone().add(one.corners[1]).add(one.corners[2]);
                const { x, y, z } = middle.divideScalar(3);
                if (y > 0.01) found.add([x, y, z].map((n) => n.toFixed(2)).join());
            }
        });
    }
    return [...found];
}
