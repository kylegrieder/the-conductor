import {
    BufferAttribute,
    InterleavedBuffer,
    InterleavedBufferAttribute,
    type BufferGeometry,
} from 'three';

const DIRECTION = 127;
const SHADE = 65535;

function slimNormals(geometry: BufferGeometry): void {
    const normal = geometry.getAttribute('normal');
    const values = new Int8Array(normal.count * 4);
    for (let i = 0; i < normal.count; i++) {
        values[i * 4] = Math.round(normal.getX(i) * DIRECTION);
        values[i * 4 + 1] = Math.round(normal.getY(i) * DIRECTION);
        values[i * 4 + 2] = Math.round(normal.getZ(i) * DIRECTION);
    }
    geometry.setAttribute('normal', new BufferAttribute(values, 4, true));
}

function slimColours(geometry: BufferGeometry): void {
    const colour = geometry.getAttribute('color');
    const values = new Uint16Array(colour.count * 4);
    const shade = (value: number) => Math.round(Math.min(Math.max(value, 0), 1) * SHADE);
    for (let i = 0; i < colour.count; i++) {
        values[i * 4] = shade(colour.getX(i));
        values[i * 4 + 1] = shade(colour.getY(i));
        values[i * 4 + 2] = shade(colour.getZ(i));
    }
    // Phones read corners fastest when each starts on a multiple of four bytes.
    const padded = new InterleavedBuffer(values, 4);
    geometry.setAttribute('color', new InterleavedBufferAttribute(padded, 3, 0, true));
}

// Halves what each corner's direction and colour take up, because all of it is read every frame.
export function slimGeometry(geometry: BufferGeometry): BufferGeometry {
    slimNormals(geometry);
    slimColours(geometry);
    return geometry;
}
