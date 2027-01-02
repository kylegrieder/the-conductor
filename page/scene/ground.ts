import {
    Group,
    LinearFilter,
    Mesh,
    Path,
    Shape,
    ShapeGeometry,
    type BufferGeometry,
    type Object3D,
    type Texture,
    type Vector2,
} from 'three';

import type { ResortMap } from '../map/types';
import { paintLamplight } from './brush';
import { createGlow } from './glow';
import { paintGround, paintShade, type Layers } from './ground-paint';
import { planLamplight } from './lamplight';
import { litMaterial, type Uniforms } from './materials';
import { contains, extent, points, ring, segments } from './outline';
import { between, createRandom, type Random } from './random';
import { planLateLight } from './late-light';
import { hotelPaths, hotelPlazas } from './resort-grounds';
import { rideBulbs } from './ride-lights';
import { homeLight } from './town-light';
import { CUTTING, RAMPS } from './underpass';
import { createWater, type WaterBody } from './water';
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
const MURKY = { r: 0.04, g: 0.075, b: 0.035 };
function tintOf(shore: readonly Vector2[]) {
    const { x0, x1, z0, z1 } = extent(shore);
    const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
    if (x > -13.5 && x < -9 && z > -43 && z < -40) return CREEK;
    if (inBay(x, z)) return BAY;
    // The Jungle Cruise's river is dyed a murky green, which hides its rails
    if (x > -13 && x < -3 && z > -28 && z < -10) return MURKY;
    // The rapids run in the shade of the pines
    if (x > -22 && x < -4 && z > 13 && z < 27) return SHADED;
    if (x > 0 && x < 15 && z > -55 && z < -51) return SHADED;
    return x < -14 && x > -30 && z < -31 && z > -48 ? RIVER : CLEAR;
}

export function bodiesOf({ water }: ResortMap, hasStage = true): readonly WaterBody[] {
    const [sx = 0, sz = 0] = PLATFORM;
    const platform = points(PLATFORM);
    const bodies = water.map(({ outline, holes }) => {
        const [shore, islands] = [points(outline), holes.map(points)];
        const stage = hasStage && contains(ring(outline), sx, sz);
        return { shore, islands: stage ? [...islands, platform] : islands, tint: tintOf(shore) };
    });
    return hasStage ? [...bodies, { shore: platform, islands: [], tint: STAGE }] : bodies;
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

// Soft light looks the same when it is painted small.
const HOME_SCALE = 2.5;

function paintHomeLight(map: ResortMap): Texture {
    const texture = paintLamplight(homeLight(map), HOME_SCALE);
    // The shader only looks here for some points, where a graphics chip cannot choose a smaller copy.
    texture.generateMipmaps = false;
    texture.minFilter = LinearFilter;
    return texture;
}

export function createGround(
    map: ResortMap,
    uniforms: Uniforms,
    random: Random,
    small: boolean,
    layers?: Layers,
): Object3D {
    const zones = createZones(map);
    uniforms.groundMap.value = paintGround(map, zones, random, small, layers);
    uniforms.shadeMap.value = paintShade(map);
    uniforms.lampMap.value = paintLamplight(planLamplight(map, zones));
    uniforms.homeMap.value = paintHomeLight(map);
    uniforms.lateMap.value = planLateLight(map).texture();
    const land = new Mesh(landGeometry(), litMaterial(uniforms, { surface: 'ground' }));
    land.receiveShadow = true;
    const hotels = { ...map, paths: hotelPaths(map), plazas: hotelPlazas(map) };
    // The hotels' lamps have dice of their own, or every tree planted afterwards would move.
    const posts = [...lampPosts(map, random), ...lampPosts(hotels, createRandom(29))];
    const amber = posts.map((_, i) => [1, 0.6, 0.26][i % 3] ?? 0);
    const lamps = createGlow(posts, amber, { size: 0.42, strength: 0.62 }, uniforms);
    const { positions, colours } = rideBulbs(map);
    const bulbs = createGlow(positions, colours, { size: 0.2, strength: 1.1 }, uniforms);
    return new Group().add(
        land,
        createWater(bodiesOf(map, layers?.hasStage), uniforms),
        lamps,
        bulbs,
    );
}
