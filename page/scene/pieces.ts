import {
    BufferAttribute,
    BufferGeometry,
    Color,
    Matrix4,
    Mesh,
    Object3D,
    Vector3,
    type ColorRepresentation,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { HOURS_STEP, LIT_GLASS, WALL } from './architecture';
import type { Vec3 } from './astronomy';
import { litMaterial, type Uniforms } from './materials';
import { shareCorners } from './share-corners';
import { dropGroundFaces, slimGeometry } from './slim-geometry';

// A tower of hotel rooms, by how wide each of them is and how high each floor.
export interface Rooms {
    readonly bay: number;
    readonly storey: number;
    // One of the HOURS in architecture.ts.
    readonly hours?: number;
}

export type Put = (
    geometry: BufferGeometry,
    colour: ColorRepresentation | 'painted',
    at: Vec3,
    adjust?: (piece: Object3D) => void,
    // One of the window patterns in architecture.ts, for upright faces.
    windows?: number | Rooms,
) => void;

// Sharing corners saves the GPU work, and a copy lets one shape be put in several places.
function indexed(geometry: BufferGeometry): BufferGeometry {
    if (!geometry.index) return shareCorners(geometry);
    // A box's own clone builds a whole new box first, only to throw it away.
    const copy = new BufferGeometry().setIndex(geometry.index);
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
        if (name !== 'uv') copy.setAttribute(name, attribute.clone());
    }
    return copy;
}

function coloured(geometry: BufferGeometry, colour: ColorRepresentation): BufferGeometry {
    const { r, g, b } = new Color(colour);
    const { count } = geometry.getAttribute('position');
    const colours = new Float32Array(count * 3);
    for (let i = 0; i < colours.length; i += 3) colours.set([r, g, b], i);
    return geometry.setAttribute('color', new BufferAttribute(colours, 3));
}

export const around = (count: number, draw: (angle: number, i: number) => void): void => {
    for (let i = 0; i < count; i++) draw((i / count) * Math.PI * 2, i);
};

// Patterns that light every face of a shape, not only the upright ones.
const WHOLE: ReadonlySet<number> = new Set([WALL.neon, WALL.icy, WALL.tiles, WALL.snowy]);

// Measures a round wall along its curve, so that its courses of stone or tiles run on unbroken.
export function alongRound(shape: BufferGeometry, radius: number): BufferGeometry {
    const uv = shape.getAttribute('uv');
    const along = Float32Array.from(
        { length: uv.count },
        (_, i) => uv.getX(i) * Math.PI * 2 * radius,
    );
    return shape.setAttribute('along', new BufferAttribute(along, 1));
}

// The wall shader needs each point's place along its wall, its pattern and which windows are lit.
function addWindows(geometry: BufferGeometry, windows: number | Rooms, seed: number): void {
    const [position, normal, round] = ['position', 'normal', 'along'].map((name) =>
        geometry.getAttribute(name),
    );
    if (!position || !normal) return;
    const rooms = typeof windows === 'object' ? windows : undefined;
    const mark = typeof windows === 'object' ? WALL.rooms + (windows.hours ?? 0) : windows;
    const pattern = mark % HOURS_STEP;
    geometry.computeBoundingBox();
    const { x: west = 0, z: north = 0 } = geometry.boundingBox?.min ?? {};
    const bay = rooms?.bay ?? 1;
    const walls = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
        const upright = Math.abs(normal.getY(i)) < 0.5 || WHOLE.has(pattern);
        const across = Math.abs(normal.getX(i)) > Math.abs(normal.getZ(i));
        const along = round?.getX(i) ?? (across ? position.getZ(i) : position.getX(i));
        const place = rooms ? (along - (across ? north : west)) / bay : along;
        walls.set([place, upright && pattern ? mark : 0, seed + (rooms?.storey ?? 0)], i * 3);
    }
    geometry.setAttribute('wall', new BufferAttribute(walls, 3));
}

const glassIn = (colour: unknown): number => (LIT_GLASS.has(colour) ? WALL.glass : 0);

export type Pieces = ReturnType<typeof createPieces>;

const withHours = (windows: number | Rooms, hours: number): number | Rooms => {
    if (typeof windows === 'object') return { ...windows, hours: windows.hours ?? hours };
    return windows < HOURS_STEP ? windows + hours : windows;
};

// Lights put through this go out at one of the HOURS in architecture.ts, unless they have their own.
export function lightsOut(pieces: Pieces, hours: number): Pieces {
    return {
        ...pieces,
        group(...place) {
            const put = pieces.group(...place);
            return (source, colour, at, adjust, windows = glassIn(colour)) =>
                put(source, colour, at, adjust, withHours(windows, hours));
        },
    };
}

// Collects many shapes into one mesh, because drawing hundreds separately is slow on small GPUs.
// Only what never moves can be `rooted`, which leaves out the faces that lie on the ground.
export function createPieces({ windowed = false, rooted = false } = {}) {
    const geometries: BufferGeometry[] = [];
    return {
        group(x: number, z: number, scale = 1, { turn = 0, base = 0 } = {}): Put {
            const place = new Matrix4()
                .makeRotationY(turn)
                .scale(new Vector3(scale, scale, scale))
                .setPosition(x, base, z);
            return (source, colour, at, adjust, windows = glassIn(colour)) => {
                const piece = new Object3D();
                piece.position.set(...at);
                adjust?.(piece);
                piece.updateMatrix();
                const geometry = indexed(source);
                geometry.deleteAttribute('uv');
                if (colour !== 'painted') coloured(geometry, colour);
                geometry.applyMatrix4(piece.matrix);
                if (windowed) addWindows(geometry, windows, geometries.length % 50);
                geometry.deleteAttribute('along');
                geometries.push(geometry.applyMatrix4(place));
            };
        },
        // Everything put so far as one shape, for a mesh with a material of its own.
        merged: () => (geometries.length ? mergeGeometries(geometries) : undefined),
        build(uniforms: Uniforms): Mesh {
            const surface = windowed ? 'wall' : 'plain';
            const material = litMaterial(uniforms, { surface, vertexColors: true });
            const whole = mergeGeometries(geometries);
            const mesh = new Mesh(slimGeometry(rooted ? dropGroundFaces(whole) : whole), material);
            geometries.forEach((geometry) => geometry.dispose());
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            return mesh;
        },
    };
}
