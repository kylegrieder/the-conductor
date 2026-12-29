import {
    BufferGeometry,
    DoubleSide,
    Float32BufferAttribute,
    Group,
    Mesh,
    Path,
    ShaderMaterial,
    Shape,
    ShapeGeometry,
    ShapeUtils,
    type Object3D,
    type Vector2,
} from 'three';

import type { Flat, ResortMap } from '../map/types';
import { createGlow } from './glow';
import { paintGround, paintLamplight, paintShade } from './ground-paint';
import { planLamplight } from './lamplight';
import { LAMP_UV, litMaterial, type Uniforms } from './materials';
import { contains, extent, points, ring, segments } from './outline';
import { between, createRandom, type Random } from './random';
import { hotelPaths, hotelPlazas } from './resort-grounds';
import { rideBulbs } from './ride-lights';
import { CUTTING, RAMPS } from './underpass';
import { PLATFORM } from './world-of-color-water';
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

const [CLEAR, RIVER, CREEK, SHADED, BAY, STAGE] = [
    { r: 0.035, g: 0.13, b: 0.12 },
    { r: 0.016, g: 0.052, b: 0.044 },
    { r: 0.075, g: 0.045, b: 0.022 },
    { r: 0.017, g: 0.045, b: 0.046 },
    { r: 0.031, g: 0.045, b: 0.046 },
    // Redder and bluer than green, which the water's shader takes for the show's fountains
    { r: 0.047, g: 0.041, b: 0.043 },
];

const inBay = (x: number, z: number) => x > -36 && x < -8 && z > 32 && z < 48.5;

// Fantasyland's lagoon and storybook canal lie dark under their trees, as the rivers do.
function tintOf(shore: readonly Vector2[]) {
    const { x0, x1, z0, z1 } = extent(shore);
    const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
    if (x > -13.5 && x < -9 && z > -43 && z < -40) return CREEK;
    if (inBay(x, z)) return BAY;
    // The rapids run in the shade of the pines
    if (x > -22 && x < -4 && z > 13 && z < 27) return SHADED;
    if (x > 0 && x < 15 && z > -55 && z < -51) return SHADED;
    return x < -14 && x > -30 && z < -31 && z > -48 ? RIVER : CLEAR;
}

export function waterGeometry(map: ResortMap): BufferGeometry {
    const positions: number[] = [];
    const index: number[] = [];
    const tints: number[] = [];
    const add = (outline: Flat, holes: readonly Flat[], tint?: typeof STAGE) => {
        const shore = points(outline);
        const islands = holes.map(points);
        const first = positions.length / 3;
        // Triangulating can drop a repeated closing point, so the corners are read afterwards.
        const faces = ShapeUtils.triangulateShape(shore, islands);
        const { r, g, b } = tint ?? tintOf(shore);
        [shore, ...islands].flat().forEach(({ x, y }) => {
            positions.push(x, 0.035, y);
            tints.push(r, g, b);
        });
        faces.flat().forEach((corner) => index.push(corner + first));
    };
    const [sx = 0, sz = 0] = PLATFORM;
    for (const { outline, holes } of map.water) {
        const stage = contains(ring(outline), sx, sz);
        add(outline, stage ? [...holes, PLATFORM] : holes);
    }
    add(PLATFORM, [], STAGE);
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
                vec2 cell = vWorld.xz * 18.;
                vec2 blur = fwidth(cell);
                float speck = step(.88, fract(sin(dot(floor(cell), vec2(12.9, 78.2))) * 4375.5));
                // Specks smaller than a pixel would flicker as the camera moves
                speck = mix(speck, .12, smoothstep(.3, .9, max(blur.x, blur.y)));
                float jets = step(vTint.g, min(vTint.r, vTint.b)) * speck;
                vec3 colour = (vTint + jets * vec3(.03, .027, .016)) * (ambient + sunColour * max(sunDirection.y, 0.) * .32);
                colour += mix(horizon, zenith, clamp(bounced.y * 1.3, 0., 1.)) * mirror;
                colour += sunColour * pow(max(dot(bounced, sunDirection), 0.), 260.) * 3.;
                vec2 lampUv = ${LAMP_UV} + n.xz * .012;
                colour += texture2D(lampMap, lampUv).rgb * night * (.1 + .9 * lamps) * (.1 + vTint * 1.1);
                gl_FragColor = vec4(colour, 1.);
            }`,
    });
    const water = new Mesh(waterGeometry(map), material);
    water.name = 'water';
    return water;
}

// Level ground as far as the horizon, open where the avenue's ramps sink through it.
export function landGeometry(): BufferGeometry {
    const land = new Shape().absarc(0, 0, 520, 0, Math.PI * 2);
    const [west, east] = CUTTING.x;
    // A shape is drawn upright, and its top comes to lie towards the north.
    for (const { z } of RAMPS) {
        const [top, bottom] = [-z[0], -z[1]];
        land.holes.push(
            new Path()
                .moveTo(west, bottom)
                .lineTo(west, top)
                .lineTo(east, top)
                .lineTo(east, bottom),
        );
    }
    return new ShapeGeometry(land, 72).rotateX(-Math.PI / 2);
}

export function createGround(
    map: ResortMap,
    uniforms: Uniforms,
    random: Random,
    small: boolean,
): Object3D {
    const zones = createZones(map);
    uniforms.groundMap.value = paintGround(map, zones, random, small);
    uniforms.shadeMap.value = paintShade(map);
    uniforms.lampMap.value = paintLamplight(planLamplight(map, zones));
    const land = new Mesh(landGeometry(), litMaterial(uniforms, { surface: 'ground' }));
    land.receiveShadow = true;
    const hotels = { ...map, paths: hotelPaths(map), plazas: hotelPlazas(map) };
    // The hotels' lamps have dice of their own, or every tree planted afterwards would move.
    const posts = [...lampPosts(map, random), ...lampPosts(hotels, createRandom(29))];
    const amber = posts.map((_, i) => [1, 0.6, 0.26][i % 3] ?? 0);
    const lamps = createGlow(posts, amber, { size: 0.42, strength: 0.62 }, uniforms);
    const { positions, colours } = rideBulbs(map);
    const bulbs = createGlow(positions, colours, { size: 0.2, strength: 1.1 }, uniforms);
    return new Group().add(land, createWater(map, uniforms), lamps, bulbs);
}
