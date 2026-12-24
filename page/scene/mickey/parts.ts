import {
    BufferGeometry,
    Euler,
    Float32BufferAttribute,
    Group,
    Matrix4,
    Mesh,
    Quaternion,
    Vector3,
    type ColorRepresentation,
    type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Vec3 } from '../astronomy';
import { screenColour, type Cel } from './cel';

export interface Look {
    readonly paint: ColorRepresentation;
    // Below zero means flat paint that no light touches.
    readonly gloss?: number;
    readonly inked?: boolean;
}

interface Placing {
    readonly at?: Vec3;
    readonly size?: Vec3;
    readonly turned?: Vec3;
}

export function painted(source: BufferGeometry, look: Look): BufferGeometry {
    const { count } = source.getAttribute('position');
    const { r, g, b } = screenColour(look.paint);
    const fill = (values: readonly number[]) =>
        new Float32BufferAttribute(
            Array.from({ length: count }, () => values).flat(),
            values.length,
        );
    source.deleteAttribute('uv');
    source.setAttribute('paint', fill([r, g, b]));
    source.setAttribute('gloss', fill([look.gloss ?? 0]));
    source.setAttribute('ink', fill([look.inked === false ? 0 : 1]));
    return source;
}

// Two meshes over one geometry: the paint, and the ink line around it.
export function drawn(
    geometry: BufferGeometry,
    cel: Pick<Cel, 'solid' | 'ink'>,
    fill: Material = cel.solid,
): Group {
    const meshes = [new Mesh(geometry, fill), new Mesh(geometry, cel.ink)];
    meshes.forEach((mesh) => (mesh.frustumCulled = false));
    return new Group().add(...meshes);
}

const matrixFor = ({ at = [0, 0, 0], size = [1, 1, 1], turned = [0, 0, 0] }: Placing) =>
    new Matrix4().compose(
        new Vector3(...at),
        new Quaternion().setFromEuler(new Euler(...turned)),
        new Vector3(...size),
    );

// Merges shapes that move together, so a whole glove costs the same as one finger.
export function createParts() {
    const shapes: BufferGeometry[] = [];
    const parts = {
        add(source: BufferGeometry, look: Look, ...placing: readonly Placing[]) {
            const shape = painted(source, look);
            placing.forEach((step) => shape.applyMatrix4(matrixFor(step)));
            shapes.push(shape);
            return parts;
        },
        build(): BufferGeometry {
            const merged = mergeGeometries(shapes);
            shapes.forEach((shape) => shape.dispose());
            return merged;
        },
    };
    return parts;
}
