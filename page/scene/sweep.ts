import { BufferGeometry, Float32BufferAttribute, Vector3, type Curve } from 'three';

// A flat-topped beam along a curve, which stays level where the curve bends.
export function sweep(
    curve: Curve<Vector3>,
    steps: number,
    width: number,
    height: number,
): BufferGeometry {
    const ahead = new Vector3();
    const rings = Array.from({ length: steps + 1 }, (_, i) => {
        const at = curve.getPointAt(i / steps);
        curve.getTangentAt(i / steps, ahead);
        const side = new Vector3(ahead.z, 0, -ahead.x).normalize().multiplyScalar(width / 2);
        const corner = (across: number, up: number) =>
            at
                .clone()
                .addScaledVector(side, across)
                .setY(at.y + (up * height) / 2);
        return [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)];
    });
    const corners = rings.slice(1).flatMap((next, i) =>
        next.flatMap((c, j) => {
            const [a, b, d] = [rings[i]?.[j], rings[i]?.[(j + 1) % 4], next[(j + 1) % 4]];
            return a && b && d ? [a, d, b, a, c, d] : [];
        }),
    );
    const geometry = new BufferGeometry();
    const flat = corners.flatMap((corner) => corner.toArray());
    geometry.setAttribute('position', new Float32BufferAttribute(flat, 3));
    geometry.computeVertexNormals();
    return geometry;
}
