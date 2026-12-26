import { BufferAttribute, type BufferGeometry } from 'three';

// Lets each triangle reuse the corners of the one before it, as the two halves of a wall can.
export function shareCorners(geometry: BufferGeometry): BufferGeometry {
    if (geometry.index) return geometry;
    const attributes = Object.entries(geometry.attributes);
    const { count } = geometry.getAttribute('position');
    const alike = (a: number, b: number) =>
        attributes.every(([, { array, itemSize }]) => {
            for (let i = 0; i < itemSize; i++) {
                if (
                    Math.abs((array[a * itemSize + i] ?? 0) - (array[b * itemSize + i] ?? 0)) > 1e-5
                )
                    return false;
            }
            return true;
        });
    const kept: number[] = [];
    const index = new Uint32Array(count);
    for (let corner = 0; corner < count; corner++) {
        const before = corner - (corner % 3) - 3;
        const same = [before, before + 1, before + 2].find((at) => at >= 0 && alike(at, corner));
        index[corner] = same === undefined ? kept.push(corner) - 1 : (index[same] ?? 0);
    }
    for (const [name, { array, itemSize }] of attributes) {
        const values = new Float32Array(kept.length * itemSize);
        kept.forEach((from, to) => {
            for (let i = 0; i < itemSize; i++) {
                values[to * itemSize + i] = array[from * itemSize + i] ?? 0;
            }
        });
        geometry.setAttribute(name, new BufferAttribute(values, itemSize));
    }
    return geometry.setIndex(new BufferAttribute(index, 1));
}
