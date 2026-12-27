import {
    Texture,
    BufferGeometry,
    CircleGeometry,
    DoubleSide,
    Float32BufferAttribute,
    Group,
    Mesh,
    ShaderMaterial,
    ShapeUtils,
    type Object3D,
    type Vector2,
} from 'three';

import type { ResortMap } from '../map/types';
import { createGlow } from './glow';
import { paintGround, paintLamplight, paintShade } from './ground-paint';
import { litMaterial, MAP_UV, type Uniforms } from './materials';
import { extent, points, segments } from './outline';
import { between, type Random } from './random';
import { createZones } from './zones';

const LAMP_GAP = 1.6;
const LAMP_HEIGHT = 0.42;

export function lampPosts(map: ResortMap, random: Random): readonly number[] {
    const plazas = map.plazas.map((outline) => [...outline, ...outline.slice(0, 2)]);
    return [...map.paths, ...plazas].flatMap(segments).flatMap(([from, to]) => {
        const length = from.distanceTo(to);
        const posts: number[] = [];
        for (let along = between(random, 0, LAMP_GAP); along < length; along += LAMP_GAP) {
            const { x, y } = from.clone().lerp(to, along / length);
            posts.push(x, LAMP_HEIGHT, y);
        }
        return posts;
    });
}

const [CLEAR, RIVER, CREEK] = [
    { r: 0.035, g: 0.13, b: 0.12 },
    { r: 0.016, g: 0.052, b: 0.044 },
    { r: 0.075, g: 0.045, b: 0.022 },
];

// The Rivers of America with their coves are dark green, and Big Thunder's creek is brown.
function tintOf(shore: readonly Vector2[]) {
    const { x0, x1, z0, z1 } = extent(shore);
    const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
    if (x > -13.5 && x < -9 && z > -43 && z < -40) return CREEK;
    return x < -14 && x > -30 && z < -31 && z > -48 ? RIVER : CLEAR;
}

function waterGeometry(map: ResortMap): BufferGeometry {
    const positions: number[] = [];
    const index: number[] = [];
    const tints: number[] = [];
    for (const { outline, holes } of map.water) {
        const shore = points(outline);
        const islands = holes.map(points);
        const first = positions.length / 3;
        // Triangulating can drop a repeated closing point, so the corners are read afterwards.
        const faces = ShapeUtils.triangulateShape(shore, islands);
        const { r, g, b } = tintOf(shore);
        [shore, ...islands].flat().forEach(({ x, y }) => {
            positions.push(x, 0.035, y);
            tints.push(r, g, b);
        });
        faces.flat().forEach((corner) => index.push(corner + first));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('tint', new Float32BufferAttribute(tints, 3));
    geometry.setIndex(index);
    return geometry;
}

function createWater(map: ResortMap, uniforms: Uniforms): Mesh {
    const material = new ShaderMaterial({
        side: DoubleSide,
        uniforms: { ...uniforms },
        vertexShader: `
            attribute vec3 tint;
            varying vec3 vWorld, vTint;
            void main() {
                vWorld = position;
                vTint = tint;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: `
            varying vec3 vWorld, vTint;
            uniform float time, night, lamps;
            uniform sampler2D lampMap;
            uniform vec3 zenith, horizon, sunDirection, sunColour, ambient;
            void main() {
                vec2 q = vWorld.xz * 2.2;
                vec3 n = normalize(vec3(
                    .10 * (sin(q.x * 1.7 + time * .9) + sin(q.x * 3.1 - q.y * 2.3 + time * 1.4) * .6), 1.,
                    .10 * (cos(q.y * 1.9 - time * .8) + sin(q.x * 2.7 + q.y * 3.3 - time * 1.2) * .6)));
                vec3 eye = normalize(cameraPosition - vWorld);
                vec3 bounced = reflect(-eye, n);
                float mirror = .04 + .96 * pow(1. - max(dot(n, eye), 0.), 4.);
                vec3 colour = vTint * (ambient + sunColour * max(sunDirection.y, 0.) * .32);
                colour += mix(horizon, zenith, clamp(bounced.y * 1.3, 0., 1.)) * mirror;
                colour += sunColour * pow(max(dot(bounced, sunDirection), 0.), 260.) * 3.;
                vec2 mapUv = ${MAP_UV} + n.xz * .015;
                colour += texture2D(lampMap, mapUv).rgb * night * (.1 + .9 * lamps) * .9;
                gl_FragColor = vec4(colour, 1.);
            }`,
    });
    return new Mesh(waterGeometry(map), material);
}

// Vite fingerprints both images. Development and failed downloads use the same painters.
const files = import.meta.glob<string>('../generated/{shade,lamps}.webp', {
    eager: true,
    query: '?url',
    import: 'default',
});
export function loadPaint() {
    return Promise.all(
        ['shade', 'lamps'].map(async (name) => {
            const url = files['../generated/' + name + '.webp'];
            if (!url || import.meta.env.DEV) return;
            const image = new Image();
            image.src = url;
            try {
                await image.decode();
            } catch {
                return;
            }
            const texture = new Texture(image);
            texture.flipY = false;
            texture.needsUpdate = true;
            return texture;
        }),
    );
}

export function createGround(
    map: ResortMap,
    uniforms: Uniforms,
    random: Random,
    small: boolean,
    scale = small ? 10 : 16,
    baked: readonly (Texture | undefined)[] = [],
): Object3D {
    const zones = createZones(map);
    uniforms.groundMap.value = paintGround(map, zones, random, small, scale);
    uniforms.shadeMap.value = baked[0] ?? paintShade(map);
    uniforms.lampMap.value = baked[1] ?? paintLamplight(map, zones);
    const land = new Mesh(
        new CircleGeometry(520, 72).rotateX(-Math.PI / 2),
        litMaterial(uniforms, { surface: 'ground' }),
    );
    land.receiveShadow = true;
    const posts = lampPosts(map, random);
    const amber = posts.map((_, i) => [1, 0.6, 0.26][i % 3] ?? 0);
    const lamps = createGlow(posts, amber, { size: 0.42, strength: 0.62 }, uniforms);
    return new Group().add(land, createWater(map, uniforms), lamps);
}
