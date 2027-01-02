import {
    Color,
    DoubleSide,
    FrontSide,
    MeshLambertMaterial,
    Texture,
    Vector2,
    Vector3,
    Vector4,
    type ColorRepresentation,
} from 'three';

import { LIGHT_HOURS } from './light-hours';
import { HOURS_STEP } from './architecture';
import { noStretches } from './make-way';

// The part of the map with painted ground, in map units.
export const PAINTED = { x: -56, z: -84, width: 96, depth: 150 } as const;

// Lamplight reaches further than the painted ground does, over the roads and the town all round.
export const LAMPED = { x: -114, z: -118, width: 208, depth: 212 } as const;

// Nobody lives between these edges, so no light from homes is looked up there.
export const RESORT_CORE = { x: -83, z: -83, width: 116, depth: 146 } as const;
const CORE_UV = `(vWorld.xz - vec2(${RESORT_CORE.x}., ${RESORT_CORE.z}.)) / vec2(${RESORT_CORE.width}., ${RESORT_CORE.depth}.)`;
const AMONG_HOMES = `any(greaterThan(abs(${CORE_UV} - .5), vec2(.5)))`;

// Shared by every material, so one write a frame changes the light everywhere.
export function createUniforms() {
    return {
        time: { value: 0 },
        // The clock for all that goes somewhere, which keeps to the map's while the one for lights does not
        moving: { value: 0 },
        // How many seconds the developer tools have set the Guardians' lift ahead
        ahead: { value: 0 },
        // How far the Pal-A-Round has turned, for the lights that a show puts on it
        wheelTurn: { value: 0 },
        night: { value: 0 },
        lamps: { value: 1 },
        // How many of the homes and hotel rooms are still up, and how many are up again
        awake: { value: new Vector2(1, 0) },
        // How much is still lit in the stores that close at ten, at eleven and at midnight
        open: { value: new Vector3(1, 1, 1) },
        rain: { value: 0 },
        wet: { value: 0 },
        // Where each vehicle on Main Street is and which way it faces, for guests to step aside
        vehicles: { value: Array.from({ length: 4 }, () => new Vector4(0, 9999, 0, 1)) },
        stretches: { value: noStretches() },
        ropes: { value: new Vector3() },
        pointSize: { value: 1 },
        // How many pixels wide the nearest guests may be drawn.
        guestCap: { value: 9 },
        ambient: { value: new Color() },
        sunColour: { value: new Color() },
        sunDirection: { value: new Vector3(0, 1, 0) },
        zenith: { value: new Color() },
        horizon: { value: new Color() },
        // 1 where the device can spare the sums for leafy trees and weathered walls
        fine: { value: 0 },
        // 1 while the picture is kept in packed floats, which have no negatives and coarser steps.
        coarse: { value: 0 },
        groundMap: { value: new Texture() },
        lampMap: { value: new Texture() },
        // The glow round homes, which dims as their lights go out
        homeMap: { value: new Texture() },
        shadeMap: { value: new Texture() },
        // Where lamps stay on after the parks have closed
        lateMap: { value: new Texture() },
    };
}
export type Uniforms = ReturnType<typeof createUniforms>;

export const MAP_UV = `(vWorld.xz - vec2(${PAINTED.x}., ${PAINTED.z}.)) / vec2(${PAINTED.width}., ${PAINTED.depth}.)`;

// Its fourth channel says how far up the light carries, from a path lamp to a floodlit mountain.
export const LAMP_UV = `(vWorld.xz - vec2(${LAMPED.x}., ${LAMPED.z}.)) / vec2(${LAMPED.width}., ${LAMPED.depth}.)`;
// Whoever uses this declares lateMap and lamps before it, and `at` is a vec2 of x and z.
export const lampsOn = (at: string): string =>
    `max(lamps, .75 * texture2D(lateMap, (${at} - vec2(${LAMPED.x}., ${LAMPED.z}.)) / vec2(${LAMPED.width}., ${LAMPED.depth}.)).r)`;

const NOISE = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(
        mix(hash(i), hash(i + vec2(1, 0)), f.x),
        mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

const GROUND = `
vec3 beyond = mix(vec3(.17, .17, .12), vec3(.10, .15, .07), noise(vWorld.xz * .09)) * (.8 + .4 * noise(vWorld.xz * .6));
vec3 painted = texture2D(groundMap, mapUv).rgb * (.86 + .28 * noise(vWorld.xz * 9.) * noise(vWorld.xz * 3.1));
diffuseColor.rgb = mix(beyond, painted, inside);
diffuseColor.rgb *= mix(1., .45 + .55 * texture2D(shadeMap, mapUv).r, inside);
if (fine > 0.)
    diffuseColor.rgb *= 1. + (noise(vWorld.xz * 38.) - .5) * .3 * (1. - smoothstep(.2, .8, length(fwidth(vWorld.xz * 38.))));`;

// Clumps of leaves that catch the light, for as long as they are big enough to see.
const LEAF = `
// Turned, as the grid that noise is made on would show on a flat side
vec3 twig = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6) * vWorld * 17.;
float leafy = fine * (1. - smoothstep(.3, 1.1, length(fwidth(twig))));
if (leafy > 0.) {
    vec3 tuft = vec3(noise(twig.xy), noise(twig.yz + 7.), noise(twig.zx + 3.));
    tuft = tuft + tuft.yzx - 1.;
    vec3 leaf = twig.zxy * 2.3;
    vec3 blade = vec3(noise(leaf.yx), noise(leaf.zy + 5.), noise(leaf.xz + 9.));
    tuft += (blade + blade.zxy - 1.) * .7;
    normal = normalize(normal + (viewMatrix * vec4(tuft, 0.)).xyz * .6 * leafy);
    diffuseColor.rgb *= 1. + leafy * tuft.z * .42;
}
diffuseColor.rgb *= .6 + .85 * noise(vWorld.xz * 7. + vWorld.y * 5.) * (.55 + .6 * clamp(vWorld.y, 0., 1.));`;

// Hotel rooms are counted in bays, with the height of a storey kept in the fraction of their seed.
const LIT_GLASS = `
if (pattern == 14) {
    float shelf = .6 + .5 * noise(vec2(vWall.x * 5. + vWall.z, vWorld.y * 7.));
    totalEmissiveRadiance += vec3(1., .62, .3) * shelf * night * (.1 + .9 * on) * .85 * lightsOn(hours, piece, 1.);
} else {
    vec2 room = vec2(vWall.x, vWorld.y / fract(vWall.z));
    vec2 f = fract(room), w = fwidth(room) + 1e-4;
    float detail = 1. - smoothstep(.35, .9, max(w.x, w.y));
    float chance = hash(floor(room) + floor(vWall.z)), tone = hash(floor(room).yx + 9.7);
    vec2 pane2 = smoothstep(vec2(.1, .2) - w, vec2(.1, .2) + w, f) * (1. - smoothstep(vec2(.9, .86) - w, vec2(.9, .86) + w, f));
    float pane = mix(.5, pane2.x * pane2.y, detail);
    float drawn = step(abs(f.x - .5), .12 + .3 * tone);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .4, .36), pane * (1. - drawn) * detail * .7);
    float share = mix(.2, .52, on), lit = mix(share, step(chance, share), detail);
    vec3 lamp = tone > .92 ? vec3(.4, .6, 1.) : mix(vec3(1., .5, .18), vec3(1., .72, .42), tone);
    totalEmissiveRadiance += lamp * pane * lit * mix(.55, 1., drawn) * (.55 + .6 * fract(tone * 7.)) * lightsOn(hours, floor(room) + floor(vWall.z), detail) * night * 1.5;
}`;

// Rough blocks of grey, rose and blue, then rounded tiles, which snow covers but for a few islands.
const MASONRY = `
    bool stone = pattern == 19;
    vec2 size = stone ? vec2(.115, .062) : vec2(.046, .05);
    vec2 course = vec2(vWall.x, vWorld.y) / size;
    vec2 w = fwidth(course) + 1e-4;
    course.x += .5 * mod(floor(course.y), 2.);
    vec2 f = fract(course);
    float detail = 1. - smoothstep(.35, .9, max(w.x, w.y));
    float chance = hash(floor(course)), hue = hash(floor(course).yx + 3.1);
    if (stone) {
        float joint = max(1. - smoothstep(.0, .06 + w.x, min(f.x, 1. - f.x)), 1. - smoothstep(.0, .1 + w.y, min(f.y, 1. - f.y)));
        vec3 blush = hue < .3 ? vec3(1.14, .97, .94) : hue > .72 ? vec3(.92, .99, 1.12) : vec3(1.);
        diffuseColor.rgb *= mix(vec3(.96), blush * (.84 + .32 * chance) * (1. - .3 * joint), detail);
    } else {
        float lap = 1. - .38 * (1. - smoothstep(.0, .3, f.y - .5 * (f.x - .5) * (f.x - .5)));
        diffuseColor.rgb *= mix(.92, (.82 + .36 * chance) * lap, detail);
    }
    if (pattern == 21) {
        vec2 drift = vWorld.xz * 9. + vWorld.y * vec2(5., -4.);
        float thin = .8 * noise(drift) + .2 * noise(drift * 2.7 + 4.);
        diffuseColor.rgb = mix(vec3(.84, .9, .97), diffuseColor.rgb, smoothstep(.66, .71, thin) * .85);
    }`;

// Numbered by WALL in architecture.ts. Detail fades to an average tone in the distance,
// where it would otherwise shimmer.
const WALL = `
int marked = int(vWall.y + .5), hours = marked / ${HOURS_STEP}, pattern = marked - hours * ${HOURS_STEP};
vec2 piece = vec2(floor(vWall.z + .5), floor(vWall.x));
if (pattern == 16) {
    totalEmissiveRadiance += diffuseColor.rgb * night * (.15 + .85 * on) * 2.2 * lightsOn(hours, piece, 1.);
} else if (pattern == 17) {
    float pick = hash(vec2(floor(vWall.z + .5), floor((vWorld.y - .52) / .2325)));
    vec3 hue = pick < .25 ? vec3(1., .08, .04) : pick < .45 ? vec3(.03, .14, 1.) : pick < .65 ? vec3(1., .3, .02) : pick < .85 ? vec3(1., .05, .35) : vec3(.03, .7, .2);
    diffuseColor.rgb *= 1. - .85 * night;
    totalEmissiveRadiance += hue * night * (.35 + .65 * on) * .8;
} else if (pattern == 18) {
    float up = smoothstep(.6, 4.2, vWorld.y);
    vec3 cold = mix(vec3(.04, .17, .75), vec3(.22, .46, 1.), up);
    totalEmissiveRadiance += diffuseColor.rgb * cold * night * sqrt(up) * (.12 + .88 * on) * 1.35;
} else if (pattern > 18) {
    ${MASONRY}
} else if (pattern > 13) {
    ${LIT_GLASS}
} else if (pattern > 0) {
    vec2 at = vec2(vWall.x, vWorld.y);
    vec2 cell = vec2(.36, .42);
    vec4 hole = vec4(.24, .76, .3, .82);
    vec3 frame = vec3(-1.), glass = vec3(.05, .075, .1);
    float border = .07, share = 1.;
    if (pattern == 2) { cell = vec2(.28, .44); hole = vec4(.3, .7, .24, .84); frame = vec3(.93, .9, .82); }
    if (pattern == 3) { cell = vec2(.44, .46); hole = vec4(.36, .64, .34, .74); frame = vec3(.13, .06, .03); share = .55; }
    if (pattern == 4) { cell = vec2(.42, .46); hole = vec4(.34, .66, .28, .76); frame = vec3(.85, .77, .6); }
    if (pattern == 5) { cell = vec2(.62, .56); hole = vec4(.34, .66, .24, .7); frame = vec3(.2, .27, .26); share = .3; }
    if (pattern == 6) { cell = vec2(.3, .9); hole = vec4(.36, .64, .14, .86); }
    if (pattern == 7) { cell = vec2(.62, .52); hole = vec4(.02, .98, .42, .8); }
    if (pattern == 8) { cell = vec2(.42, .5); hole = vec4(.26, .74, .06, .72); }
    if (pattern == 9) { cell = vec2(.32, .46); hole = vec4(.34, .66, .1, .84); frame = vec3(.07, .16, .12); border = .15; }
    if (pattern == 10) { cell = vec2(.5, .54); hole = vec4(.28, .72, .26, .78); frame = vec3(.95); border = .1; share = .75; }
    if (pattern == 12) { cell = vec2(.55, .5); hole = vec4(.36, .64, .3, .72); frame = vec3(.3, .2, .1); share = .5; }
    if (pattern == 13) { cell = vec2(.5, .56); hole = vec4(.16, .84, .22, .86); frame = vec3(.12, .13, .14); border = .04; }
    vec2 grid = at / cell, f = fract(grid), w = fwidth(grid) + 1e-4;
    float detail = 1. - smoothstep(.35, .9, max(w.x, w.y));
    float chance = hash(floor(grid) + floor(vWall.z + .5));
    float fine = 1. - smoothstep(.02, .07, max(fwidth(at.x), fwidth(at.y)));
    if (pattern == 3) {
        float lean = mod(floor(grid.x), 2.) < 1. ? f.x : 1. - f.x;
        float beams = max(max(1. - smoothstep(.05, .05 + w.x, min(f.x, 1. - f.x)), 1. - smoothstep(.07, .07 + w.y, f.y)),
            (1. - smoothstep(.05, .05 + w.x + w.y, abs(lean - f.y))) * step(share, chance));
        diffuseColor.rgb = mix(diffuseColor.rgb, frame, beams * .85 * max(detail, .3));
    }
    if (pattern == 4) diffuseColor.rgb *= 1. - .3 * fine * smoothstep(.75, .95, fract(at.x / .09));
    if (pattern == 5) diffuseColor.rgb *= .8 + .35 * noise(vec2(at.x * 3. + vWall.z, at.y * 1.2)) - .12 * noise(at * 14.) * fine;
    if (pattern == 6) diffuseColor.rgb *= 1. - .16 * step(.5, fract(at.x / .6)) + .12 * step(.9, fract(at.y / .3));
    if (pattern == 7) diffuseColor.rgb *= 1. - .14 * fine * smoothstep(.94, .98, fract(at.x / .31));
    if (pattern == 11) diffuseColor.rgb *= 1. - .1 * fine * step(.5, fract(at.x / .16));
    if (pattern == 12) diffuseColor.rgb *= .78 + .3 * mix(.6, sin(fract(at.y / .11) * 3.14), fine);
    if (pattern == 13) diffuseColor.rgb *= 1. - .18 * fine * step(.8, fract(at.y / .05));
    if (pattern != 11) {
        vec2 low = hole.xz, high = hole.yw;
        // Arches narrow towards the top.
        if (pattern == 8 || pattern == 5) {
            float curve = smoothstep(.45, 1., (f.y - low.y) / (high.y - low.y));
            low.x += curve * curve * .2; high.x -= curve * curve * .2;
        }
        vec2 inside2 = smoothstep(low - w, low + w, f) * (1. - smoothstep(high - w, high + w, f));
        vec2 around2 = smoothstep(low - border - w, low - border + w, f) * (1. - smoothstep(high + border - w, high + border + w, f));
        float open = step(chance, share);
        float pane = inside2.x * inside2.y * open, rim = around2.x * around2.y * open;
        if (frame.r >= 0.) diffuseColor.rgb = mix(diffuseColor.rgb, frame, rim * detail * .9);
        pane = mix(.2 * share, pane, detail);
        diffuseColor.rgb = mix(diffuseColor.rgb, glass, pane * .75);
        if (pattern == 9 && at.y > cell.y) {
            float rail = max(step(f.y, .05), step(abs(f.y - .27), .03));
            float bars = step(f.y, .27) * step(.6, fract(at.x / .055));
            diffuseColor.rgb = mix(diffuseColor.rgb, frame * .5, max(rail, bars * fine) * detail * .9);
        }
        float lit = mix(.5, step(.42, chance), detail);
        lit *= lightsOn(hours, floor(grid) + floor(vWall.z + .5), detail);
        totalEmissiveRadiance += vec3(1., .55, .2) * pane * lit * night * (.12 + .88 * on) * 1.9;
    }
}
diffuseColor.rgb *= .8 + .2 * clamp(vWorld.y * 1.6, 0., 1.);`;

const FADES_UPWARDS = `light *= exp(-max(vWorld.y, 0.) * (.8 - .72 * lamp.a));`;
// Lamps shine up at walls and rocks, and leave flat roofs dark unless they stand on the roof itself.
const SPARES_ROOFS = `
    float flatness = abs(normalize(cross(dFdx(vWorld), dFdy(vWorld))).y);
    light *= 1. - .8 * smoothstep(.93, .99, flatness) * smoothstep(.4, .8, vWorld.y) * step(lamp.a, .97);`;
// Most of the picture is ground and leaves, which are spared the sums that they don't need.
const lamplight = (surface: Surface): string => `
if (night > 0.) {
    vec4 lamp = texture2D(lampMap, ${LAMP_UV});
    if (${AMONG_HOMES}) lamp.rgb += texture2D(homeMap, ${LAMP_UV}).rgb * roomsLit();
    float light = night * (.08 + .92 * on) * 1.5;
    ${surface === 'ground' ? '' : FADES_UPWARDS}
    ${/wall|plain/.test(surface) ? SPARES_ROOFS : ''}
    totalEmissiveRadiance += (diffuseColor.rgb${surface === 'leaf' ? '' : ' + .22 * puddle'}) * lamp.rgb * light;
}`;

// Wet paving darkens, and shines with the sky where it is seen at a slant or lies in a puddle.
const wetness = (surface: Surface): string => `
float puddle = 0.;
if (wet > 0.) {
    ${
        surface === 'ground' || surface === 'road'
            ? 'float soaked = wet * (1. - .85 * smoothstep(.01, .05, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)));'
            : 'float soaked = wet * .8 * smoothstep(.9, .99, abs(normalize(cross(dFdx(vWorld), dFdy(vWorld))).y));'
    }
    float slant = pow(1. - clamp(normalize(cameraPosition - vWorld).y, 0., 1.), 3.);
    puddle = soaked * smoothstep(.5, .72, .6 * noise(vWorld.xz * 1.3) + .4 * noise(vWorld.xz * 5.1));
    float shine = min(soaked * (.06 + .5 * slant) + puddle * (.12 + .3 * slant), .8);
    diffuseColor.rgb *= (1. - .38 * soaked) * (1. - shine);
    totalEmissiveRadiance += horizon * shine * .75;
}`;

// Painted lines, from each point's place across the road, along it, and the number of lanes.
// Two-way roads have a negative number of lanes.
const ROAD = `
float lanes = abs(vWall.z), wide = max(fwidth(vWall.x), 1e-4);
float far = 1. - smoothstep(.1, .5, wide);
float lane = abs(vWall.x - floor(vWall.x + .5));
float dash = step(fract(vWall.y / 1.2), .36);
float between = step(.5, vWall.x) * step(vWall.x, lanes - .5);
float middle = vWall.z < 0. ? 1. - smoothstep(.1, .1 + wide, abs(vWall.x - lanes * .5)) : 0.;
float side = 1. - smoothstep(.05, .05 + wide, min(vWall.x, lanes - vWall.x) - .04);
float paint = (1. - smoothstep(.04, .04 + wide, lane)) * dash * between * (1. - middle);
diffuseColor.rgb *= .85 + .3 * noise(vWorld.xz * 3.);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62), max(paint, side * .6) * far);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .42, .06), middle * far);`;

// Lamps are numbered 1 at the front and 2 at the back.
const CAR = `
if (vWall.x > .5) {
    diffuseColor.rgb = vWall.x < 1.5 ? vec3(.9) : vec3(.35, .01, .01);
    totalEmissiveRadiance += (vWall.x < 1.5 ? vec3(1., .86, .6) : vec3(1., .04, .02)) * night * 6.;
}`;

// Weather and wear, so that no wall or roof is one even colour.
const GRAIN = `
if (fine > 0.) {
diffuseColor.rgb *= .88 + .24 * noise(vWorld.xz * 2.3 + vWorld.y * 1.7)
    + (noise(vec2(vWorld.x + vWorld.z, vWorld.y) * 26.) - .5) * .16 * (1. - smoothstep(.2, .8, length(fwidth(vWorld * 26.))));
}`;

export type Surface = 'ground' | 'leaf' | 'wall' | 'plain' | 'road' | 'car';
const SURFACES: Readonly<Record<Surface, string>> = {
    ground: GROUND,
    leaf: LEAF,
    wall: WALL + GRAIN,
    plain: GRAIN,
    road: ROAD,
    car: CAR,
};
// These need extra facts about each point, carried in the attribute named "wall".
const DETAILED: ReadonlySet<Surface> = new Set(['wall', 'road', 'car']);

function vertexShader(source: string, surface: Surface): string {
    const detailed = DETAILED.has(surface);
    return source
        .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vWorld;
            ${detailed ? 'attribute vec3 wall; varying vec3 vWall;' : ''}`,
        )
        .replace(
            '#include <project_vertex>',
            `#include <project_vertex>
            vec4 worldPoint = vec4(transformed, 1.);
            #ifdef USE_INSTANCING
                worldPoint = instanceMatrix * worldPoint;
            #endif
            vWorld = (modelMatrix * worldPoint).xyz;
            ${detailed ? 'vWall = wall;' : ''}`,
        );
}

function fragmentShader(source: string, surface: Surface): string {
    return source
        .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vWorld;
            ${DETAILED.has(surface) ? 'varying vec3 vWall;' : ''}
            uniform sampler2D groundMap, lampMap, homeMap, shadeMap, lateMap;
            uniform float night, lamps, wet, fine;
            uniform vec3 horizon;
            ${NOISE}
            ${LIGHT_HOURS}`,
        )
        .replace(
            '#include <emissivemap_fragment>',
            `vec2 mapUv = ${MAP_UV};
            vec2 edge = min(mapUv, 1. - mapUv);
            float inside = smoothstep(0., .05, min(edge.x, edge.y));
            float on = ${lampsOn('vWorld.xz')};
            ${SURFACES[surface]}
            ${surface === 'leaf' ? '' : wetness(surface)}
            ${lamplight(surface)}`,
        );
}

interface LitOptions {
    readonly surface: Surface;
    readonly colour?: ColorRepresentation;
    readonly vertexColors?: boolean;
}

// One material for the whole park: real sun and shadow by day, painted lamplight by night.
export function litMaterial(uniforms: Uniforms, options: LitOptions): MeshLambertMaterial {
    const { surface, colour = '#ffffff', vertexColors = false } = options;
    const side = surface === 'ground' || surface === 'leaf' ? FrontSide : DoubleSide;
    const material = new MeshLambertMaterial({ color: colour, side, vertexColors });
    material.name = surface;
    const {
        groundMap,
        lampMap,
        homeMap,
        shadeMap,
        lateMap,
        night,
        lamps,
        awake,
        open,
        wet,
        fine,
        horizon,
    } = uniforms;
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, {
            ...{
                groundMap,
                lampMap,
                homeMap,
                shadeMap,
                lateMap,
                night,
                lamps,
                awake,
                open,
                wet,
                fine,
                horizon,
            },
        });
        shader.vertexShader = vertexShader(shader.vertexShader, surface);
        shader.fragmentShader = fragmentShader(shader.fragmentShader, surface);
    };
    // Three.js would otherwise share one compiled shader between surfaces.
    material.customProgramCacheKey = () => surface;
    return material;
}
