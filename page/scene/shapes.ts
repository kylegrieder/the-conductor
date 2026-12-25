import { BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three';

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
