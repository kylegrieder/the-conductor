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
import { shareCorners } from './share-corners';
import { slimGeometry } from './slim-geometry';

export type Put = (
    geometry: BufferGeometry,
    colour: ColorRepresentation | 'painted',
    at: Vec3,
    adjust?: (piece: Object3D) => void,
    // One of the window patterns in architecture.ts, for upright faces.
    windows?: number,
) => void;

// Sharing corners saves the GPU work, and a copy lets one shape be put in several places.
const indexed = (geometry: BufferGeometry): BufferGeometry =>
    geometry.index ? geometry.clone() : shareCorners(geometry);

function coloured(geometry: BufferGeometry, colour: ColorRepresentation): BufferGeometry {
    const { r, g, b } = new Color(colour);
    const { count } = geometry.getAttribute('position');
    const colours = Array.from({ length: count }, () => [r, g, b]).flat();
    return geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

export const around = (count: number, draw: (angle: number, i: number) => void): void => {
    for (let i = 0; i < count; i++) draw((i / count) * Math.PI * 2, i);
};

// The wall shader needs each point's place along its wall, its pattern and which windows are lit.
function addWindows(geometry: BufferGeometry, pattern: number, seed: number): void {
    const [position, normal] = ['position', 'normal'].map((name) => geometry.getAttribute(name));
    if (!position || !normal) return;
    const walls = Array.from({ length: position.count }, (_, i) => {
        const upright = Math.abs(normal.getY(i)) < 0.5;
        const across = Math.abs(normal.getX(i)) > Math.abs(normal.getZ(i));
        return [across ? position.getZ(i) : position.getX(i), upright ? pattern : 0, seed];
    }).flat();
    geometry.setAttribute('wall', new Float32BufferAttribute(walls, 3));
}

export type Pieces = ReturnType<typeof createPieces>;

// Collects many shapes into one mesh, because drawing hundreds separately is slow on small GPUs.
export function createPieces({ windowed = false } = {}) {
    const geometries: BufferGeometry[] = [];
    return {
        group(x: number, z: number, scale = 1, { turn = 0, base = 0 } = {}): Put {
            const place = new Matrix4()
                .makeRotationY(turn)
                .scale(new Vector3(scale, scale, scale))
                .setPosition(x, base, z);
            return (source, colour, at, adjust, windows = 0) => {
                const piece = new Object3D();
                piece.position.set(...at);
                adjust?.(piece);
                piece.updateMatrix();
                const geometry = indexed(source);
                geometry.deleteAttribute('uv');
                if (colour !== 'painted') coloured(geometry, colour);
                geometry.applyMatrix4(piece.matrix);
                if (windowed) addWindows(geometry, windows, geometries.length % 50);
                geometries.push(geometry.applyMatrix4(place));
            };
        },
        build(uniforms: Uniforms): Mesh {
            const surface = windowed ? 'wall' : 'plain';
            const material = litMaterial(uniforms, { surface, vertexColors: true });
            const mesh = new Mesh(slimGeometry(mergeGeometries(geometries)), material);
            geometries.forEach((geometry) => geometry.dispose());
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            return mesh;
        },
    };
}
