import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

import type { Vec3 } from '../astronomy';

const LENGTHS = 16;
const SIDES = 8;
const AWAY = new Vector3(0, 0, 1);

export interface Hose {
    readonly geometry: BufferGeometry;
    // Runs from a to d, pulled toward b and c on the way.
    bend(a: Vec3, b: Vec3, c: Vec3, d: Vec3): void;
}

// Limbs with no elbows or knees, which is how cartoons of the time were drawn.
export function createHose(radius: number, taper = 0): Hose {
    const corners = (LENGTHS + 1) * (SIDES + 1);
    const positions = new BufferAttribute(new Float32Array(corners * 3), 3);
    const normals = new BufferAttribute(new Float32Array(corners * 3), 3);
    const index = Array.from({ length: LENGTHS * SIDES }, (_, i) => {
        const a = Math.floor(i / SIDES) * (SIDES + 1) + (i % SIDES);
        const b = a + SIDES + 1;
        return [a, b, a + 1, b, b + 1, a + 1];
    }).flat();
    const geometry = new BufferGeometry()
        .setIndex(index)
        .setAttribute('position', positions)
        .setAttribute('normal', normals);
    const [middle, along, across, around, out] = [
        new Vector3(),
        new Vector3(),
        new Vector3(),
        new Vector3(),
        new Vector3(),
    ];
    return {
        geometry,
        bend(a, b, c, d) {
            for (let i = 0; i <= LENGTHS; i++) {
                const t = i / LENGTHS;
                const u = 1 - t;
                const at = (k: 0 | 1 | 2) =>
                    u * u * u * a[k] +
                    3 * u * u * t * b[k] +
                    3 * u * t * t * c[k] +
                    t * t * t * d[k];
                const slope = (k: 0 | 1 | 2) =>
                    u * u * (b[k] - a[k]) + 2 * u * t * (c[k] - b[k]) + t * t * (d[k] - c[k]);
                middle.set(at(0), at(1), at(2));
                along.set(slope(0), slope(1), slope(2)).normalize();
                across.crossVectors(along, AWAY).normalize();
                around.crossVectors(across, along);
                for (let j = 0; j <= SIDES; j++) {
                    const angle = (j / SIDES) * Math.PI * 2;
                    out.copy(across)
                        .multiplyScalar(Math.cos(angle))
                        .addScaledVector(around, Math.sin(angle));
                    const corner = i * (SIDES + 1) + j;
                    normals.setXYZ(corner, out.x, out.y, out.z);
                    out.multiplyScalar(radius * (1 - taper * t)).add(middle);
                    positions.setXYZ(corner, out.x, out.y, out.z);
                }
            }
            positions.needsUpdate = true;
            normals.needsUpdate = true;
        },
    };
}
