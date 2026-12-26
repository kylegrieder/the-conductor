import { Box3, Matrix4, Object3D, Ray, Triangle, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';

import { addBuenaVista } from '../page/scene/buena-vista';
import { createPieces, type Pieces } from '../page/scene/pieces';

const CLOSE = 0.006;

interface Part {
    readonly box: Box3;
    readonly corners: readonly Vector3[];
    readonly faces: readonly Triangle[];
}

function partOf(geometry: BufferGeometry): Part {
    const position = geometry.getAttribute('position');
    const corners = Array.from({ length: position.count }, (_, i) =>
        new Vector3().fromBufferAttribute(position, i),
    );
    const faces = Array.from({ length: corners.length / 3 }, (_, i) => {
        const [a, b, c] = corners.slice(i * 3, i * 3 + 3);
        return new Triangle(a, b, c);
    });
    return { box: new Box3().setFromPoints([...corners]), corners, faces };
}

// Draws the land into separate parts instead of one mesh.
function partsOf(draw: (pieces: Pieces) => void): readonly Part[] {
    const parts: Part[] = [];
    draw({
        ...createPieces(),
        group(x, z, scale = 1, { turn = 0, base = 0 } = {}) {
            const place = new Matrix4()
                .makeRotationY(turn)
                .scale(new Vector3(scale, scale, scale))
                .setPosition(x, base, z);
            return (source, _colour, at, adjust) => {
                const piece = new Object3D();
                piece.position.set(...at);
                adjust?.(piece);
                piece.updateMatrix();
                const loose = source.index ? source.toNonIndexed() : source.clone();
                parts.push(partOf(loose.applyMatrix4(piece.matrix).applyMatrix4(place)));
            };
        },
    });
    return parts;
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

function floating(parts: readonly Part[]): readonly Part[] {
    let front = parts.filter(({ box }) => box.min.y < 0.012);
    const left = new Set(parts.filter((part) => !front.includes(part)));
    while (front.length) {
        const next = [...left].filter((part) => front.some((held) => joined(held, part)));
        next.forEach((part) => left.delete(part));
        front = next;
    }
    return [...left];
}

describe('the models of Buena Vista Street', () => {
    it('have no part that hangs in mid-air', () => {
        const parts = partsOf(addBuenaVista);
        expect(parts.length).toBeGreaterThan(1000);
        const spots = floating(parts).map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });
});
