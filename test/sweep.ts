import {
    Box3,
    InstancedMesh,
    Matrix4,
    Mesh,
    Quaternion,
    Ray,
    Triangle,
    Vector3,
    type Object3D,
} from 'three';

import type { Flat } from '../page/map/types';
import { contains, extent, points, ring, type Ring } from '../page/scene/outline';

const FORWARD = new Vector3(0, 0, 1);
const CELL = 0.5;

// Every triangle of some models, filed by where it stands so that a sweep looks at only a few.
export type Scenery = ReadonlyMap<string, readonly Triangle[]>;

// Everywhere that one shape stands, leaving out copies that are shrunk away to nothing.
function placesOf(part: Mesh): readonly Matrix4[] {
    if (!(part instanceof InstancedMesh)) return [part.matrixWorld];
    return Array.from({ length: part.count }, (_, i) => {
        const place = new Matrix4();
        part.getMatrixAt(i, place);
        return place.premultiply(part.matrixWorld);
    }).filter((place) => place.determinant() !== 0);
}

function trianglesOf(model: Object3D): Triangle[] {
    const found: Triangle[] = [];
    model.updateMatrixWorld(true);
    model.traverse((part) => {
        if (!(part instanceof Mesh)) return;
        const position = part.geometry.getAttribute('position');
        const { index } = part.geometry;
        for (const place of placesOf(part)) {
            const corner = (i: number) =>
                new Vector3()
                    .fromBufferAttribute(position, index ? index.getX(i) : i)
                    .applyMatrix4(place);
            for (let i = 0; i < (index?.count ?? position.count); i += 3) {
                found.push(new Triangle(corner(i), corner(i + 1), corner(i + 2)));
            }
        }
    });
    return found;
}

const cells = ({ min, max }: Box3): string[] => {
    const names: string[] = [];
    for (let x = Math.floor(min.x / CELL); x <= Math.floor(max.x / CELL); x++) {
        for (let z = Math.floor(min.z / CELL); z <= Math.floor(max.z / CELL); z++) {
            names.push(`${x},${z}`);
        }
    }
    return names;
};

export function sceneryOf(...models: readonly Object3D[]): Scenery {
    const filed = new Map<string, Triangle[]>();
    for (const triangle of models.flatMap(trianglesOf)) {
        const box = new Box3().setFromPoints([triangle.a, triangle.b, triangle.c]);
        for (const name of cells(box)) {
            const list = filed.get(name);
            if (list) list.push(triangle);
            else filed.set(name, [triangle]);
        }
    }
    return filed;
}

// Where a ray first meets a triangle, looking only at the triangles near it.
export function firstHit(
    scenery: Scenery,
    from: Vector3,
    towards: Vector3,
    reach: number,
): Vector3 | undefined {
    const ray = new Ray(from, towards.clone().normalize());
    const near = cells(new Box3().setFromPoints([from, ray.at(reach, new Vector3())]));
    const hits = near.flatMap((name) =>
        (scenery.get(name) ?? []).flatMap(({ a, b, c }) => {
            const met = ray.intersectTriangle(a, b, c, false, new Vector3());
            return met && met.distanceTo(from) <= reach ? [met] : [];
        }),
    );
    return hits.sort((a, b) => a.distanceTo(from) - b.distanceTo(from))[0];
}

// Whether anything stands straight above or below a point, within reach.
export const covers = (scenery: Scenery, at: Vector3, way: 'up' | 'down', reach: number) =>
    firstHit(scenery, at, new Vector3(0, way === 'up' ? 1 : -1, 0), reach) !== undefined;

// Tells whether a point is inside any of many outlines, looking closely only at those around it.
export function insideAny(outlines: readonly Flat[]): (x: number, z: number) => boolean {
    const filed = new Map<string, (ReturnType<typeof extent> & { corners: Ring })[]>();
    for (const outline of outlines) {
        const box = extent(points(outline));
        const { x0, x1, z0, z1 } = box;
        const shape = { corners: ring(outline), ...box };
        for (const name of cells(new Box3(new Vector3(x0, 0, z0), new Vector3(x1, 0, z1)))) {
            const list = filed.get(name);
            if (list) list.push(shape);
            else filed.set(name, [shape]);
        }
    }
    return (x, z) =>
        filed
            .get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`)
            ?.some(
                ({ corners, x0, x1, z0, z1 }) =>
                    x >= x0 && x <= x1 && z >= z0 && z <= z1 && contains(corners, x, z),
            ) ?? false;
}

// Whether a box that faces along `ahead`, or is turned that way, cuts through any triangle.
export function strikes(
    scenery: Scenery,
    at: Vector3,
    ahead: Vector3 | Quaternion,
    size: Vector3,
): boolean {
    const turn =
        ahead instanceof Quaternion
            ? ahead
            : new Quaternion().setFromUnitVectors(FORWARD, ahead.clone().normalize());
    const place = new Matrix4().compose(at, turn, new Vector3(1, 1, 1));
    const box = new Box3().setFromCenterAndSize(new Vector3(), size);
    const into = place.clone().invert();
    const moved = new Triangle();
    return cells(box.clone().applyMatrix4(place)).some((name) =>
        scenery.get(name)?.some((triangle) => {
            moved.copy(triangle);
            for (const corner of [moved.a, moved.b, moved.c]) corner.applyMatrix4(into);
            return box.intersectsTriangle(moved);
        }),
    );
}
