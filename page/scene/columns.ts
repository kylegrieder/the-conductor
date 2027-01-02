import {
    Color,
    CustomBlending,
    CylinderGeometry,
    DoubleSide,
    Group,
    InstancedBufferAttribute,
    InstancedMesh,
    Matrix4,
    MeshBasicMaterial,
    OneFactor,
    OneMinusSrcAlphaFactor,
    RingGeometry,
    ShaderMaterial,
    type BufferGeometry,
    type Material,
    type Object3D,
    type PerspectiveCamera,
    type Vector3,
} from 'three';

import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';
import type { RideLook } from '../../shared/park-now';
import type { Tier } from './areas';
import { LAND_SPOTS } from './land-waits';
import type { Uniforms } from './materials';
import { landColour } from './zones';

const RING_SHARE = 1.65;
const [WIDE, SLIM] = [0.31, 0.21];
// The middle of the band that lies round the foot of a column.
export const RING = WIDE * RING_SHARE * 0.9;

export interface ColumnShape {
    readonly height: number;
    readonly radius: number;
    readonly colour: string;
    readonly hollow: boolean;
    readonly striped?: boolean;
}

const DOWN_RED = '#ff2413';
const UNMAPPED_LAND = '#ffffff';
const EASE_SPEED = 6;
const GONE = 0.01;
// How far away the camera is when a tower is drawn at its own size.
const USUAL_DISTANCE = 34;
// Less than one, so that towers still look a little further away from further away.
const KEEPS_SIZE = 0.85;

const heightOf = (minutes: number) => minutes * 0.105 + 0.35;

export const columnScale = (distance: number): number => (distance / USUAL_DISTANCE) ** KEEPS_SIZE;

const TOUCHED_RADIUS = 0.62;
// How many pixels to each side of a tower still count as on it.
export function columnPixels(camera: PerspectiveCamera, foot: Vector3, tall: number): number {
    const away = foot.distanceTo(camera.position);
    const scale = (camera.projectionMatrix.elements[5] * tall) / 2;
    return (TOUCHED_RADIUS * columnScale(away) * scale) / away;
}

export function columnShape(look: RideLook, land: string): ColumnShape | null {
    const colour = landColour(land) ?? UNMAPPED_LAND;
    switch (look.kind) {
        case 'wait':
            return { height: heightOf(look.minutes), radius: WIDE, colour, hollow: false };
        case 'forecast': {
            const height = heightOf(look.minutes);
            return { height, radius: WIDE, colour, hollow: true, striped: true };
        }
        case 'down':
            return { height: 1, radius: SLIM, colour: DOWN_RED, hollow: false };
        case 'open':
            return { height: 0.6, radius: WIDE, colour, hollow: true };
        case 'closed':
        case 'no-forecast':
        case 'unknown':
            return null;
    }
}

const VERTEX = `
attribute float hollow;
varying vec3 vColour;
varying float vHeight, vFacing, vHollow, vTall;
void main() {
    vColour = instanceColor;
    vTall = uv.y * instanceMatrix[1][1];
    vHeight = uv.y;
    vHollow = hollow;
    vec4 view = modelViewMatrix * instanceMatrix * vec4(position, 1.);
    vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(normal.x, 0., normal.z));
    vFacing = abs(dot(n, normalize(-view.xyz)));
    gl_Position = projectionMatrix * view;
}`;

const FRAGMENT = `
varying vec3 vColour;
varying float vHeight, vFacing, vHollow, vTall;
uniform float time, night, softness, glow, cover, coarse;
void main() {
    float y = clamp(vHeight, 0., 1.);
    float facing = clamp(vFacing, .001, 1.);
    float rim = pow(1. - facing, 2.);
    float cap = smoothstep(.965, .985, y);
    float ripple = sin(y * 46. - time * 3.2);
    float bright = (mix(.45, 1., pow(1. - y, .7)) + cap * 1.6) * (.86 + .14 * ripple);
    vec3 glowing = vColour * bright * pow(facing, softness) * glow;
    float solid = cover * (.42 + .4 * rim + .5 * cap);
    vec3 glass = mix(vColour * 1.15, vec3(1.3), .25 * rim + .35 * cap + .12 * ripple) * solid;
    // Dark ripples go below nothing, so packed floats take that light from what is behind instead.
    float below = coarse * max(-min(min(glass.r, glass.g), glass.b), 0.);
    glass += below;
    solid += below / .3;
    float edges = max(max(smoothstep(.84, .9, y), 1. - smoothstep(.1, .16, y)), smoothstep(.75, .95, rim));
    float stripes = max(smoothstep(.5, .58, fract(vTall * 1.6)), smoothstep(.94, .97, y));
    float shown = vHollow > 1.5 ? stripes : mix(1., edges, vHollow);
    gl_FragColor = vec4(mix(glass, glowing, night), clamp(solid, 0., 1.) * (1. - night)) * shown;
}`;

function beam(
    { time, night, coarse }: Uniforms,
    softness: number,
    glow: number,
    cover: number,
): Material {
    return new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        // Covers what is behind it by day and only adds light to it by night.
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneMinusSrcAlphaFactor,
        uniforms: {
            time,
            night,
            coarse,
            softness: { value: softness },
            glow: { value: glow },
            cover: { value: cover },
        },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
    });
}

// Towers stand for rides, or from further away for whole lands.
export type TowerLevel = Exclude<Tier, 'parks'>;

interface Column {
    readonly id: string;
    readonly x: number;
    readonly z: number;
    readonly land: string;
    readonly foot: number;
    readonly level: TowerLevel;
    shape: ColumnShape | null;
    standing: boolean;
    height: number;
    radius: number;
}

export interface Columns {
    readonly object: Object3D;
    show(looks: readonly RideLook[]): void;
    setShown(level: TowerLevel | undefined): void;
    // The intro grows every column from the ground by raising its share from 0 to 1.
    move(step: number, grown?: number, scale?: number): void;
    topOf(id: string): number;
}

function meshesFor(count: number, uniforms: Uniforms) {
    const hollow = new InstancedBufferAttribute(new Float32Array(count), 1);
    const tube = new CylinderGeometry(1, 1, 1, 28, 1, true)
        .translate(0, 0.5, 0)
        .setAttribute('hollow', hollow);
    const flat = new MeshBasicMaterial({ transparent: true, depthWrite: false });
    const mesh = (geometry: BufferGeometry, material: Material) => {
        const instances = new InstancedMesh(geometry, material, count);
        instances.frustumCulled = false;
        return instances;
    };
    return {
        hollow,
        flat,
        outer: mesh(tube, beam(uniforms, 1.3, 1.1, 1)),
        core: mesh(tube, beam(uniforms, 0.6, 2.6, 1.3)),
        ring: mesh(new RingGeometry(0.8, 1, 44).rotateX(-Math.PI / 2), flat),
    };
}

export function createColumns(
    map: ResortMap,
    uniforms: Uniforms,
    calm: boolean,
    feet: ReadonlyMap<string, number> = new Map(),
): Columns {
    const lands = new Map(RIDES.map(({ id, land }) => [id, land]));
    const spots = [
        ...map.rides.map(({ id, x, z }) => ({
            ...{ id, x, z, land: lands.get(id) ?? '' },
            level: 'rides' as const,
        })),
        ...LAND_SPOTS.map((spot) => ({ ...spot, level: 'lands' as const })),
    ];
    const columns = spots.map(({ id, ...spot }): Column => ({
        id,
        ...spot,
        foot: feet.get(id) ?? 0,
        shape: null,
        standing: false,
        height: 0,
        radius: 0,
    }));
    const byId = new Map(columns.map((column) => [column.id, column]));
    const { hollow, flat, outer, core, ring } = meshesFor(columns.length, uniforms);
    let share = 1;
    let size = 1;
    let shown: TowerLevel | undefined = 'rides';
    const matrix = new Matrix4();
    const colour = new Color();

    function paint(column: Column, i: number): void {
        if (!column.shape) return;
        colour.set(column.shape.colour);
        [outer, core, ring].forEach((mesh) => mesh.setColorAt(i, colour));
        hollow.setX(i, column.shape.striped ? 2 : column.shape.hollow ? 1 : 0);
    }

    function place(column: Column, i: number): void {
        const { x, z, foot, shape, height, radius } = column;
        const down = shape?.colour === DOWN_RED;
        const pulse = down && !calm ? 0.6 + 0.4 * Math.sin(uniforms.time.value * 3 + i) : 1;
        const put = (mesh: InstancedMesh, width: number, tall: number) =>
            mesh.setMatrixAt(i, matrix.makeScale(width, tall, width).setPosition(x, foot + 0.1, z));
        const tall = Math.max(height * share * size, 0.001);
        const inner = shape?.hollow ? 0 : down ? 0.3 * pulse : 0.27;
        put(outer, radius * size, tall);
        put(core, radius * size * inner, tall);
        put(ring, radius * size * (down ? 2.6 * pulse : RING_SHARE), 1);
    }

    columns.forEach((_, i) => [outer, core, ring].forEach((mesh) => mesh.setColorAt(i, colour)));
    return {
        object: new Group().add(outer, core, ring),
        topOf(id) {
            const column = byId.get(id);
            return column ? column.foot + column.height * size : 0;
        },
        show(looks) {
            const known = new Map(looks.map((look) => [look.id, look]));
            columns.forEach((column, i) => {
                const look = known.get(column.id);
                const shape = look ? columnShape(look, column.land) : null;
                column.standing = shape !== null;
                // A closing ride keeps its last look while its column shrinks away.
                column.shape = shape ?? column.shape;
                paint(column, i);
            });
            hollow.needsUpdate = true;
            for (const { instanceColor } of [outer, core, ring]) {
                if (instanceColor) instanceColor.needsUpdate = true;
            }
        },
        setShown(level) {
            shown = level;
        },
        move(step, grown = 1, scale = 1) {
            share = grown;
            size = scale;
            const eased = calm ? 1 : 1 - Math.exp(-step * EASE_SPEED);
            columns.forEach((column, i) => {
                const goal = shown === column.level && column.standing ? column.shape : null;
                const { height, radius } = goal ?? { height: 0, radius: 0 };
                column.height += (height - column.height) * eased;
                column.radius += (radius - column.radius) * eased;
                if (!goal && column.height < GONE) column.height = column.radius = 0;
                place(column, i);
            });
            [outer, core, ring].forEach((mesh) => (mesh.instanceMatrix.needsUpdate = true));
            flat.color.setScalar(1 + 1.2 * uniforms.night.value);
        },
    };
}
