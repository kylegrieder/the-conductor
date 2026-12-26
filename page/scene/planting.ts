import {
    Color,
    ConeGeometry,
    Group,
    IcosahedronGeometry,
    Vector3,
    type BufferGeometry,
    type Object3D,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

import type { ResortMap } from '../map/types';
import type { Vec3 } from './astronomy';
import { HEIGHT_SCALE } from './building-mesh';
import { createGlow } from './glow';
import { instanced, type Instance } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { plants, type Plant } from './plants';
import { between, pick, type Random } from './random';
import { createTriangleList, toGeometry } from './triangle-list';
import { createZones, type Zones } from './zones';

// Shrubs, and trees away from the rides, are too small on screen to need a full set of triangles.
const DETAILED_WITHIN = 7;

const LEAVES = ['#4a6b36', '#58763c', '#3d5f35', '#667f45', '#466540'] as const;
const FLOWERS = ['#c8506a', '#e0b34a', '#5f8a3c', '#5f8a3c'] as const;
const FAIRY_LIGHTS: readonly [Vec3, ...Vec3[]] = [
    [1, 0.62, 0.25],
    [1, 0.62, 0.25],
    [1, 0.2, 0.1],
    [0.2, 1, 0.55],
];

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

function instanceOf({ kind, x, z, size, up }: Plant, random: Random): Instance {
    const turn = between(random, 0, 6);
    if (kind === 'palm') {
        return { at: [x, 0, z], size: [size, between(random, 1, 1.5), 1], turn };
    }
    const colour = new Color(pick(random, LEAVES)).multiplyScalar(between(random, 0.8, 1.2));
    if (kind === 'conifer') {
        const shape: Vec3 = [size * 0.75, size * 1.9, size * 0.75];
        return { at: [x, 0, z], size: shape, turn, colour: colour.multiplyScalar(0.72) };
    }
    if (kind === 'shrub') {
        if (random() < 0.25) colour.lerp(new Color(pick(random, FLOWERS)), 0.6);
        return { at: [x, size * 0.35, z], size: [size, size * 0.8, size], turn, colour };
    }
    const height = up ?? size * 0.62 * HEIGHT_SCALE;
    return { at: [x, height, z], size: [size, size * 1.1, size], turn, colour };
}

// Lists the lights in the order their trees disappear, with the share of trees that keeps each one.
function fairyLights(groups: readonly (readonly Plant[])[], zones: Zones, random: Random) {
    const lights = groups.flatMap((group) =>
        group.flatMap(({ kind, x, z, size }, i) => {
            const strung = kind === 'round' && zones.nearest(x, z).distance < 12 && random() < 0.55;
            const offset = () => between(random, -0.5, 0.5) * size;
            return Array.from({ length: strung ? 2 : 0 }, () => ({
                at: [x + offset(), between(random, 0.4, size * 1.3), z + offset()],
                colour: pick(random, FAIRY_LIGHTS),
                // A little later than its tree, whose place in the count is rounded
                share: (i + 1) / group.length,
            }));
        }),
    );
    return lights.sort((a, b) => a.share - b.share);
}

export interface Planting {
    readonly object: Object3D;
    setShare(share: number): void;
}

export function createPlanting(map: ResortMap, uniforms: Uniforms, random: Random): Planting {
    const list = plants(map, random);
    const leaf = litMaterial(uniforms, { surface: 'leaf' });
    const plain = litMaterial(uniforms, { surface: 'plain', vertexColors: true });
    leaf.name = plain.name = 'plant';
    const zones = createZones(map);
    const [detailed, simple]: [Plant[], Plant[]] = [[], []];
    for (const plant of list) {
        const { kind, x, z } = plant;
        const nearRide = zones.nearest(x, z).distance < DETAILED_WITHIN;
        if (kind === 'round') (nearRide ? detailed : simple).push(plant);
        if (kind === 'shrub') simple.push(plant);
    }
    const place = (some: readonly Plant[]) => some.map((plant) => instanceOf(plant, random));
    const all = (kind: Plant['kind']) => place(list.filter((plant) => plant.kind === kind));
    const meshes = [
        instanced(lumpy(1), leaf, place(detailed)),
        instanced(lumpy(0), leaf, place(simple)),
        instanced(new ConeGeometry(0.42, 1, 7, 1).translate(0, 0.5, 0), leaf, all('conifer')),
        instanced(palmGeometry(), plain, all('palm')),
    ];
    const counts = meshes.map(({ count }) => count);
    const lights = fairyLights([detailed, simple], zones, random);
    const glow = createGlow(
        lights.flatMap(({ at }) => at),
        lights.flatMap(({ colour }) => [...colour]),
        { size: 0.34, strength: 0.85 },
        uniforms,
    );
    return {
        object: new Group().add(...meshes, glow),
        // The list is already shuffled, so drawing its first part thins the whole park evenly.
        setShare(share) {
            meshes.forEach((mesh, i) => (mesh.count = Math.round((counts[i] ?? 0) * share)));
            glow.geometry.setDrawRange(0, lights.filter((light) => light.share <= share).length);
        },
    };
}
