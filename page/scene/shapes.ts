import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three';

// Stands a flat shape on its edge, with its first axis running forward.
export const ON_EDGE = new Matrix4().makeBasis(
    new Vector3(0, 0, 1),
    new Vector3(1, 0, 0),
    new Vector3(0, 1, 0),
);

// A roof with its ridge running back from the street.
export function wedge(width: number, height: number, depth: number): BufferGeometry {
    const [x, z] = [width / 2, depth / 2];
    const [a, b, top] = [
        [-x, 0],
        [x, 0],
        [0, height],
    ] as const;
    const at = ([px, y]: readonly [number, number], pz: number) => [px, y, pz];
    const slope = (from: readonly [number, number], to: readonly [number, number]) => [
        ...[at(from, z), at(from, -z), at(to, -z)],
        ...[at(from, z), at(to, -z), at(to, z)],
    ];
    const points = [
        ...[at(a, z), at(b, z), at(top, z)],
        ...[at(b, -z), at(a, -z), at(top, -z)],
        ...slope(b, top),
        ...slope(top, a),
    ];
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
}

// Four slopes rising to a smaller flat top.
export function slopes(
    width: number,
    height: number,
    depth: number,
    share: number,
): BufferGeometry {
    const geometry = new CylinderGeometry(share * Math.SQRT1_2, Math.SQRT1_2, 1, 4)
        .rotateY(Math.PI / 4)
        .scale(width, height, depth)
        .toNonIndexed();
    geometry.computeVertexNormals();
    return geometry;
}

// A gable whose ridge juts out beyond its walls at both ends, like a longhouse's.
export function prow(width: number, height: number, depth: number, reach: number): BufferGeometry {
    const geometry = wedge(width, height, depth);
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
        if (position.getY(i) > 0) position.setZ(i, position.getZ(i) * reach);
    }
    geometry.computeVertexNormals();
    return geometry;
}

// Joins two lines of points, one across from the other, with a band of surface.
export function band(
    near: readonly (readonly number[])[],
    far: readonly (readonly number[])[],
): BufferGeometry {
    const corners = near.slice(1).flatMap((b, i) => {
        const [a, c, d] = [near[i], far[i + 1], far[i]];
        return a && c && d ? [a, b, c, a, c, d] : [];
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
}

// A slab with upright or slanting sides round a convex outline, closed on top.
export function prism(
    outline: readonly (readonly [x: number, z: number])[],
    [low, high]: readonly [low: number, high: number],
    // How much smaller the outline is at the bottom.
    foot = 1,
): BufferGeometry {
    const area = outline.reduce((sum, [x, z], i) => {
        const [nx, nz] = outline[(i + 1) % outline.length] ?? [x, z];
        return sum + x * nz - nx * z;
    }, 0);
    const around = area > 0 ? outline.toReversed() : outline;
    const [cx, cz] = [0, 1].map(
        (axis) => around.reduce((sum, corner) => sum + (corner[axis] ?? 0), 0) / around.length,
    );
    const corners = around.flatMap(([x, z], i) => {
        const [nx, nz] = around[(i + 1) % around.length] ?? [x, z];
        const [a, b] = [
            [x * foot, low, z * foot],
            [nx * foot, low, nz * foot],
        ];
        const [c, d] = [
            [nx, high, nz],
            [x, high, z],
        ];
        return [a, b, c, a, c, d, d, c, [cx, high, cz]];
    });
    const geometry = new BufferGeometry();
    const flat = corners.flat().map((value) => value ?? 0);
    geometry.setAttribute('position', new Float32BufferAttribute(flat, 3));
    geometry.computeVertexNormals();
    return geometry;
}
