import { Color, IcosahedronGeometry, Vector3, type BufferGeometry } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Vec3 } from './astronomy';
import { createTriangleList, toGeometry } from './triangle-list';

export function lumpy(detail: number): BufferGeometry {
    const geometry = new IcosahedronGeometry(0.55, detail);
    const position = geometry.getAttribute('position');
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i);
        const { x, y, z } = point;
        point.multiplyScalar(1 + 0.16 * Math.sin(x * 13 + y * 7) * Math.cos(z * 11 - y * 5));
        position.setXYZ(i, point.x, point.y, point.z);
    }
    // The seam of its unused texture coordinates would keep corners from being shared.
    geometry.deleteAttribute('uv');
    return mergeVertices(geometry);
}

export function palmGeometry(): BufferGeometry {
    const list = createTriangleList();
    const trunk = new Color().setRGB(0.28, 0.2, 0.13);
    const [light, dark] = [new Color(), new Color()];
    light.setRGB(0.13, 0.24, 0.06);
    dark.setRGB(0.1, 0.2, 0.05);
    const top: Vec3 = [0, 1.2, 0];
    const foot = (quarter: number): Vec3 => {
        const angle = (quarter * Math.PI) / 2;
        return [Math.cos(angle) * 0.035, 0, Math.sin(angle) * 0.035];
    };
    for (let i = 0; i < 4; i++) list.add([foot(i), foot(i + 1), top], trunk);
    for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * Math.PI * 2;
        const [c, s] = [Math.cos(angle), Math.sin(angle)];
        const tip: Vec3 = [c * 0.42, 1.05, s * 0.42];
        list.add([top, [c * 0.21 - s * 0.09, 1.3, s * 0.21 + c * 0.09], tip], light);
        list.add([top, tip, [c * 0.21 + s * 0.09, 1.3, s * 0.21 - c * 0.09]], dark);
    }
    return toGeometry(list.build());
}
