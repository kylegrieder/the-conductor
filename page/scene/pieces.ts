import {
    Color,
    Float32BufferAttribute,
    Matrix4,
    Mesh,
    Object3D,
    Vector3,
    type BufferGeometry,
    type ColorRepresentation,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Vec3 } from './astronomy';
import { litMaterial, type Uniforms } from './materials';

export type Put = (
    geometry: BufferGeometry,
    colour: ColorRepresentation | 'painted',
    at: Vec3,
    adjust?: (piece: Object3D) => void,
) => void;

function coloured(geometry: BufferGeometry, colour: ColorRepresentation): BufferGeometry {
    const { r, g, b } = new Color(colour);
    const { count } = geometry.getAttribute('position');
    const colours = Array.from({ length: count }, () => [r, g, b]).flat();
    return geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

export const around = (count: number, draw: (angle: number, i: number) => void): void => {
    for (let i = 0; i < count; i++) draw((i / count) * Math.PI * 2, i);
};

// Collects many shapes into one mesh, because drawing hundreds separately is slow on small GPUs.
export function createPieces() {
    const geometries: BufferGeometry[] = [];
    return {
        group(x: number, z: number, scale = 1, { turn = 0, base = 0 } = {}): Put {
            const place = new Matrix4()
                .makeRotationY(turn)
                .scale(new Vector3(scale, scale, scale))
                .setPosition(x, base, z);
            return (source, colour, at, adjust) => {
                const piece = new Object3D();
                piece.position.set(...at);
                adjust?.(piece);
                piece.updateMatrix();
                const geometry = source.index ? source.toNonIndexed() : source;
                geometry.deleteAttribute('uv');
                if (colour !== 'painted') coloured(geometry, colour);
                geometries.push(geometry.applyMatrix4(piece.matrix).applyMatrix4(place));
            };
        },
        build(uniforms: Uniforms): Mesh {
            const material = litMaterial(uniforms, { surface: 'plain', vertexColors: true });
            const mesh = new Mesh(mergeGeometries(geometries), material);
            geometries.forEach((geometry) => geometry.dispose());
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            return mesh;
        },
    };
}
