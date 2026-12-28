import {
    AdditiveBlending,
    BufferGeometry,
    Color,
    DoubleSide,
    DynamicDrawUsage,
    Float32BufferAttribute,
    InstancedBufferAttribute,
    InstancedBufferGeometry,
    Mesh,
    ShaderMaterial,
} from 'three';

import { contains, ring } from './outline';
import { createRandom } from './random';
import { playing, type Moment, type Scene } from './world-of-color-scenes';

// The platform under the bay as surveyed in OpenStreetMap, whose long side faces the audience.
export const PLATFORM = [
    -29.94, 37.04, -31.25, 38.57, -29.82, 39.72, -22.6, 45.82, -21.32, 44.39, -22.11, 39.39, -27.29,
    37.86,
] as const;
export const MIDDLE = { x: -25.9, z: 41.1 } as const;
// Along the platform from the audience's right to its left, and out towards the audience.
export const ALONG = { x: 0.863, z: 0.506 } as const;
export const OUT = { x: 0.506, z: -0.863 } as const;
export const HALF = 5.6;

const KINDS = ['grid', 'chaser', 'whip', 'geyser', 'laser', 'flame'] as const;
type Kind = (typeof KINDS)[number];
// The highest go to 200 feet, a third as high again as the wheel behind them.
export const TALLEST: Readonly<Record<Kind, number>> = {
    grid: 1.1,
    chaser: 2.2,
    whip: 3.4,
    geyser: 7.2,
    laser: 9,
    flame: 1.8,
};
const WIDTH: Readonly<Record<Kind, number>> = {
    grid: 0.13,
    chaser: 0.15,
    whip: 0.17,
    geyser: 0.34,
    laser: 0.03,
    flame: 0.55,
};

export interface Jet {
    readonly kind: Kind;
    readonly x: number;
    readonly z: number;
    // From -1 at one end of the platform to 1 at the other.
    readonly along: number;
    readonly odd: number;
}

function rowOf(kind: Kind, count: number, out: number, reach: number): readonly Jet[] {
    return Array.from({ length: count }, (_, i): Jet => {
        const along = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
        const [a, o] = [along * reach, out - Math.abs(along) * 0.5];
        return {
            kind,
            x: MIDDLE.x + ALONG.x * a + OUT.x * o,
            z: MIDDLE.z + ALONG.z * a + OUT.z * o,
            along,
            odd: i % 2,
        };
    });
}

export function layJets(): readonly Jet[] {
    const platform = ring(PLATFORM);
    const grid = [-1.6, -1, -0.4, 0.2, 0.8, 1.4].flatMap((out) => rowOf('grid', 34, out, HALF));
    return [
        ...grid,
        ...rowOf('chaser', 64, 1.1, HALF * 0.8),
        ...rowOf('whip', 30, 0.5, HALF * 0.82),
        ...rowOf('geyser', 9, 0, HALF * 0.7),
        ...rowOf('laser', 16, -0.2, 0.1),
        ...rowOf('flame', 14, 0.3, HALF * 0.75),
    ].filter(({ x, z }) => contains(platform, x, z));
}

export interface Play {
    readonly height: number;
    readonly lean: number;
}

function playIn(scene: Scene | undefined, { kind, along, odd }: Jet, seconds: number): Play {
    if (!scene) return { height: 0, lean: 0 };
    if (kind === 'laser')
        return {
            height: scene.laser ? TALLEST.laser : 0,
            lean: Math.sin(along * 1.25 + 0.12 * Math.sin(seconds * 0.8)) * 1.3,
        };
    if (kind === 'flame') {
        if (scene.flame === 'wall')
            return {
                // Uneven along its length, and each part swells at its own slow pace
                height:
                    0.5 + 0.2 * Math.sin(along * 23) + 0.14 * Math.sin(seconds * 1.3 + along * 41),
                lean: 0,
            };
        const burst = Math.max(Math.sin(seconds * 0.7 + Math.abs(along) * 2.4), 0) ** 6;
        return { height: scene.flame ? TALLEST.flame * burst : 0, lean: 0 };
    }
    const row = scene[kind];
    if (!row) return { height: 0, lean: 0 };
    const [pattern, share] = row;
    const height = TALLEST[kind] * share * playing(pattern, along, seconds);
    if (kind !== 'whip' || !scene.lean) return { height, lean: 0 };
    const sway = Math.sin(seconds * 1.1 + along * 2);
    return { height, lean: scene.lean === 'cross' ? (odd ? 0.8 : -0.8) + sway * 0.15 : sway * 0.7 };
}

export function playAt({ scene, before, mix }: Moment, jet: Jet, seconds: number): Play {
    const [now, then] = [playIn(scene, jet, seconds), playIn(before, jet, seconds)];
    const blend = (a: number, b: number) => a + (b - a) * mix;
    return { height: blend(then.height, now.height), lean: blend(then.lean, now.lean) };
}

const STEPS = 10;
function ribbon(): BufferGeometry {
    const [places, index]: [number[], number[]] = [[], []];
    for (let i = 0; i <= STEPS; i++) {
        places.push(-1, i / STEPS, 0, 1, i / STEPS, 0);
        const at = i * 2;
        if (i < STEPS) index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(places, 3));
    return geometry.setIndex(index);
}

const vertexFor = (row: { readonly x: number; readonly z: number }) => `
attribute vec3 foot, tint;
attribute vec4 play;
varying vec2 vPlace;
varying vec3 vTint;
varying float vKind;
// Rises to its top and stops there, or falls again on the far side when it leans
vec3 pathOf(float s) {
    if (play.w > .5 && play.w < 1.5) return foot + vec3(${row.x.toFixed(4)} * play.y, 1., ${row.z.toFixed(4)} * play.y) * play.x * s;
    float gone = s * (1. + min(abs(play.y), 1.));
    float across = play.y * play.x * gone * .7;
    return foot + vec3(${row.x.toFixed(4)} * across, play.x * gone * (2. - gone), ${row.z.toFixed(4)} * across);
}
void main() {
    vPlace = position.xy;
    vTint = tint;
    vKind = play.w;
    float s = position.y;
    vec4 at = viewMatrix * vec4(pathOf(s), 1.);
    vec3 way = (viewMatrix * vec4(pathOf(s + .02) - pathOf(s - .02), 0.)).xyz;
    vec3 side = cross(way, at.xyz);
    side *= inversesqrt(max(dot(side, side), 1e-8));
    float spread = play.w > .5 && play.w < 1.5 ? 1. : .6 + .5 * s;
    at.xyz += side * position.x * play.z * spread * .5;
    gl_Position = play.x > .02 ? projectionMatrix * at : vec4(0., 0., -2., 1.);
}`;

const FRAGMENT = `
varying vec2 vPlace;
varying vec3 vTint;
varying float vKind;
uniform float seconds;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
    float edge = 1. - abs(vPlace.x), s = vPlace.y;
    // Lasers, then flames, then water
    if (vKind > .5 && vKind < 1.5) {
        gl_FragColor = vec4(vTint * edge * (1. - s) * .8, 1.);
    } else if (vKind > 1.5) {
        float lick = noise(vec2(vPlace.x * 2., s * 4. - seconds * 6.));
        // A tongue that swells just above its foot and wavers to a point
        float reach = (1. - s) * (.35 + 2.2 * s) * (.6 + .6 * lick);
        float heat = (1. - smoothstep(reach * .2, reach + .001, abs(vPlace.x))) * (1. - s) * smoothstep(0., .08, s) * step(.01, reach);
        gl_FragColor = vec4(vec3(1.9, .75, .16) * heat * 1.8, 1.);
    } else {
        float streak = .45 + .75 * noise(vec2(vPlace.x * 3., s * 9. - seconds * 5.));
        float body = edge * edge * streak * (1. - .7 * s) * (1. - smoothstep(.45, 1., s));
        gl_FragColor = vec4((vTint + .12) * body * 1.15, 1.);
    }
}`;

export interface Water {
    readonly object: Mesh;
    move(moment: Moment, seconds: number): void;
}

export function createWater(
    jets: readonly Jet[] = layJets(),
    row: { readonly x: number; readonly z: number } = ALONG,
): Water {
    const random = createRandom(71);
    const strip = ribbon();
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(strip.getIndex());
    geometry.setAttribute('position', strip.getAttribute('position'));
    geometry.instanceCount = jets.length;
    const changing = (size: number) =>
        new InstancedBufferAttribute(new Float32Array(jets.length * size), size).setUsage(
            DynamicDrawUsage,
        );
    const [plays, tints] = [changing(4), changing(3)];
    const feet = jets.flatMap(({ x, z }) => [x, 0.03, z]);
    geometry.setAttribute('foot', new InstancedBufferAttribute(new Float32Array(feet), 3));
    geometry.setAttribute('play', plays).setAttribute('tint', tints);
    const clock = { value: 0 };
    const material = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        uniforms: { seconds: clock },
        vertexShader: vertexFor(row),
        fragmentShader: FRAGMENT,
    });
    const object = new Mesh(geometry, material);
    object.name = 'fountains';
    object.frustumCulled = false;
    const uneven = jets.map(() => 0.92 + random() * 0.16);
    const [colour, other] = [new Color(), new Color()];
    const tintOf = ({ colours }: Scene, { along, kind }: Jet, seconds: number, into: Color) => {
        const band = Math.floor((along + 1) * 4.5 + seconds * 0.35 + (kind === 'whip' ? 1 : 0));
        return into.set(colours[band % 3] ?? colours[0]);
    };
    return {
        object,
        move(moment, seconds) {
            clock.value = seconds;
            jets.forEach((jet, i) => {
                const { height, lean } = playAt(moment, jet, seconds);
                const kind = jet.kind === 'laser' ? 1 : jet.kind === 'flame' ? 2 : 0;
                const width = WIDTH[jet.kind] * Math.min(height * 2.5, 1);
                plays.setXYZW(i, height * (uneven[i] ?? 1), lean, width, kind);
                tintOf(moment.scene, jet, seconds, colour);
                if (moment.before && moment.mix < 1)
                    colour.lerp(tintOf(moment.before, jet, seconds, other), 1 - moment.mix);
                tints.setXYZ(i, colour.r, colour.g, colour.b);
            });
            plays.needsUpdate = true;
            tints.needsUpdate = true;
        },
    };
}
