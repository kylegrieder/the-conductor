import {
    Box3,
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    Matrix4,
    Object3D,
    Ray,
    Triangle,
    Vector3,
} from 'three';

import { buildingMesh } from '../page/scene/building-mesh';
import { extent, ring } from '../page/scene/outline';
import { createPieces, type Pieces } from '../page/scene/pieces';
import { createRandom } from '../page/scene/random';
import { RESORT } from './map-fixture';

const CLOSE = 0.006;

export interface Part {
    readonly colour: string;
    readonly box: Box3;
    readonly corners: readonly Vector3[];
    readonly faces: readonly Triangle[];
}

function partOf(geometry: BufferGeometry, colour: string): Part {
    const position = geometry.getAttribute('position');
    const corners = Array.from({ length: position.count }, (_, i) =>
        new Vector3().fromBufferAttribute(position, i),
    );
    const faces = Array.from({ length: corners.length / 3 }, (_, i) => {
        const [a, b, c] = corners.slice(i * 3, i * 3 + 3);
        return new Triangle(a, b, c);
    });
    return { box: new Box3().setFromPoints([...corners]), colour, corners, faces };
}

// Draws the land into separate parts instead of one mesh.
export function partsOf(draw: (pieces: Pieces) => void): readonly Part[] {
    const parts: Part[] = [];
    draw({
        ...createPieces(),
        group(x, z, scale = 1, { turn = 0, base = 0 } = {}) {
            const place = new Matrix4()
                .makeRotationY(turn)
                .scale(new Vector3(scale, scale, scale))
                .setPosition(x, base, z);
            return (source, colour, at, adjust) => {
                const piece = new Object3D();
                piece.position.set(...at);
                adjust?.(piece);
                piece.updateMatrix();
                const loose = source.index ? source.toNonIndexed() : source.clone();
                const placed = loose.applyMatrix4(piece.matrix).applyMatrix4(place);
                const tint = colour === 'painted' ? colour : new Color(colour).getHexString();
                parts.push(partOf(placed, tint));
            };
        },
    });
    return parts;
}

// Turns a level face to point up, because the map winds some of its roofs the other way.
function upright(face: Float32Array): readonly number[] {
    const [a, b, c] = [0, 3, 6].map((at) => new Vector3().fromArray(face, at));
    if (!a || !b || !c || new Triangle(a, b, c).getNormal(new Vector3()).y > -0.99)
        return [...face];
    return [a, c, b].flatMap((corner) => corner.toArray());
}

// The map's own buildings within some bounds, one part for each colour of each building.
export function mappedParts(
    [west, east]: readonly [number, number],
    [north, south]: readonly [number, number],
): readonly Part[] {
    const near = RESORT.buildings.filter(({ outline }) => {
        const { x0, x1, z0, z1 } = extent(ring(outline));
        return x1 > west && x0 < east && z1 > north && z0 < south;
    });
    return near.flatMap((building) => {
        const only = { ...RESORT, buildings: [building], rocks: [], mesas: [] };
        const { positions, colours } = buildingMesh(only, createRandom(3));
        const found = new Map<string, number[]>();
        for (let i = 0; i < positions.length; i += 9) {
            const tint = new Color().fromArray(colours, i).getHexString();
            found.set(tint, [...(found.get(tint) ?? []), ...upright(positions.slice(i, i + 9))]);
        }
        return [...found].map(([tint, corners]) => {
            const geometry = new BufferGeometry();
            geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
            return partOf(geometry, tint);
        });
    });
}

const [spot, ray] = [new Vector3(), new Ray()];

function reaches(from: Part, to: Part): boolean {
    const near = to.box.clone().expandByScalar(CLOSE);
    const faces = to.faces.filter(({ a, b, c }) =>
        new Box3().setFromPoints([a, b, c]).expandByScalar(CLOSE).intersectsBox(from.box),
    );
    const touches = from.corners.some(
        (corner) =>
            near.containsPoint(corner) &&
            faces.some((face) => face.closestPointToPoint(corner, spot).distanceTo(corner) < CLOSE),
    );
    const cuts = (start: Vector3, end: Vector3) => {
        ray.set(start, end.clone().sub(start).normalize());
        return faces.some(({ a, b, c }) => {
            const hit = ray.intersectTriangle(a, b, c, false, spot);
            return hit !== null && hit.distanceTo(start) <= start.distanceTo(end);
        });
    };
    return touches || from.faces.some(({ a, b, c }) => cuts(a, b) || cuts(b, c) || cuts(c, a));
}

const joined = (a: Part, b: Part) =>
    a.box.clone().expandByScalar(CLOSE).intersectsBox(b.box) &&
    (b.box.containsBox(a.box) || reaches(a, b) || reaches(b, a));

export function floating(parts: readonly Part[]): readonly Part[] {
    let front = parts.filter(({ box }) => box.min.y < 0.012);
    const left = new Set(parts.filter((part) => !front.includes(part)));
    while (front.length) {
        const next = [...left].filter((part) => front.some((held) => joined(held, part)));
        next.forEach((part) => left.delete(part));
        front = next;
    }
    return [...left];
}

const UP = new Vector3(0.0123, 0.97, 0.021).normalize();

// Whether a point is inside a closed part, by how often a line out of it meets the surface.
function holds({ box, faces }: Part, point: Vector3): boolean {
    if (!box.containsPoint(point)) return false;
    ray.set(point, UP);
    return (
        faces.filter(({ a, b, c }) => ray.intersectTriangle(a, b, c, false, spot)).length % 2 === 1
    );
}

const [flat, other] = [new Vector3(), new Vector3()];
const SPLITS = 6;

// Points spread evenly over a triangle.
const spread = ({ a, b, c }: Triangle): Vector3[] =>
    Array.from({ length: SPLITS }, (_, i) =>
        Array.from({ length: SPLITS - i }, (__, j) => {
            const [u, v] = [(i + 0.33) / SPLITS, (j + 0.33) / SPLITS];
            return a
                .clone()
                .multiplyScalar(1 - u - v)
                .addScaledVector(b, u)
                .addScaledVector(c, v);
        }),
    ).flat();

// How much of a face of one part lies in a face of the other where either can be seen.
function sharedArea(one: Part, two: Part, near: readonly Part[]): number {
    const both = one.box
        .clone()
        .expandByScalar(0.001)
        .intersect(two.box.clone().expandByScalar(0.001));
    const facing = (part: Part) =>
        part.faces.filter(
            (face) =>
                face.getArea() > 1e-5 &&
                new Box3().setFromPoints([face.a, face.b, face.c]).intersectsBox(both),
        );
    const theirs = facing(two);
    let area = 0;
    for (const face of facing(one)) {
        face.getNormal(flat);
        const level = theirs.filter(
            (match) =>
                match.getNormal(other).dot(flat) > 0.9999 &&
                Math.abs(flat.dot(match.a) - flat.dot(face.a)) < 0.0006,
        );
        if (!level.length) continue;
        const points = spread(face);
        const seen = points.filter((point) => {
            if (point.y < 0.01) return false;
            if (
                !level.some(
                    (match) => match.closestPointToPoint(point, spot).distanceTo(point) < 0.001,
                )
            )
                return false;
            return [-0.003, 0.003].some((step) => {
                const beside = point.clone().addScaledVector(flat, step);
                return !near.some((part) => holds(part, beside));
            });
        });
        area += (face.getArea() * seen.length) / points.length;
    }
    return area;
}

// Pairs of parts in two colours that share a plane and face the same way, which flickers.
export function flickering(parts: readonly Part[], least: number): readonly string[] {
    return parts.flatMap((one, i) =>
        parts.slice(i + 1).flatMap((two) => {
            if (one.colour === two.colour) return [];
            const touch = one.box.clone().expandByScalar(0.001);
            if (!touch.intersectsBox(two.box)) return [];
            const reach = touch.intersect(two.box).expandByScalar(0.01);
            const near = parts.filter(({ box }) => box.intersectsBox(reach));
            const area = Math.min(sharedArea(one, two, near), sharedArea(two, one, near));
            if (area < least) return [];
            const { x, y, z } = reach.getCenter(spot);
            const at = [x, y, z].map((n) => n.toFixed(2)).join();
            return [`${one.colour} and ${two.colour} at ${at}, ${(area * 100).toFixed(1)} m2`];
        }),
    );
}
