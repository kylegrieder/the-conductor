import {
    Color,
    DoubleSide,
    FrontSide,
    MeshLambertMaterial,
    Texture,
    Vector3,
    type ColorRepresentation,
} from 'three';

// The part of the map with painted ground, in map units.
export const PAINTED = { x: -56, z: -84, width: 96, depth: 150 } as const;

// Shared by every material, so one write a frame changes the light everywhere.
export function createUniforms() {
    return {
        time: { value: 0 },
        night: { value: 0 },
        lamps: { value: 1 },
        pointSize: { value: 1 },
        ambient: { value: new Color() },
        sunColour: { value: new Color() },
        sunDirection: { value: new Vector3(0, 1, 0) },
        zenith: { value: new Color() },
        horizon: { value: new Color() },
        groundMap: { value: new Texture() },
        lampMap: { value: new Texture() },
        shadeMap: { value: new Texture() },
    };
}
export type Uniforms = ReturnType<typeof createUniforms>;

export const MAP_UV = `(vWorld.xz - vec2(${PAINTED.x}., ${PAINTED.z}.)) / vec2(${PAINTED.width}., ${PAINTED.depth}.)`;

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
diffuseColor.rgb *= mix(1., .45 + .55 * texture2D(shadeMap, mapUv).r, inside);`;

const LEAF = `
diffuseColor.rgb *= .6 + .85 * noise(vWorld.xz * 7. + vWorld.y * 5.) * (.55 + .6 * clamp(vWorld.y, 0., 1.));`;

// Windows fade to an average tone in the distance, where they would otherwise shimmer.
const WALL = `
if (vWall.y > .5) {
    vec2 grid = vec2(vWall.x / .36, vWorld.y / .42);
    vec2 f = fract(grid), w = fwidth(grid);
    float detail = 1. - smoothstep(.35, .9, max(w.x, w.y));
    float pane = smoothstep(.24 - w.x, .24 + w.x, f.x) * (1. - smoothstep(.76 - w.x, .76 + w.x, f.x))
        * smoothstep(.3 - w.y, .3 + w.y, f.y) * (1. - smoothstep(.82 - w.y, .82 + w.y, f.y));
    pane = mix(.2, pane, detail);
    float lit = step(.42, hash(floor(grid) + vWall.z));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .075, .1), pane * .75);
    totalEmissiveRadiance += vec3(1., .55, .2) * pane * mix(.5, lit, detail) * night * (.12 + .88 * lamps) * 1.9;
}
diffuseColor.rgb *= .8 + .2 * clamp(vWorld.y * 1.6, 0., 1.);`;

const LAMPLIGHT = `
totalEmissiveRadiance += diffuseColor.rgb * texture2D(lampMap, mapUv).rgb * inside * night
    * (.08 + .92 * lamps) * 1.5 * exp(-max(vWorld.y, 0.) * .8);`;

export type Surface = 'ground' | 'leaf' | 'wall' | 'plain';
const SURFACES: Readonly<Record<Surface, string>> = {
    ground: GROUND,
    leaf: LEAF,
    wall: WALL,
    plain: '',
};

function vertexShader(source: string, isWall: boolean): string {
    return source
        .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vWorld;
            ${isWall ? 'attribute vec3 wall; varying vec3 vWall;' : ''}`,
        )
        .replace(
            '#include <project_vertex>',
            `#include <project_vertex>
            vec4 worldPoint = vec4(transformed, 1.);
            #ifdef USE_INSTANCING
                worldPoint = instanceMatrix * worldPoint;
            #endif
            vWorld = (modelMatrix * worldPoint).xyz;
            ${isWall ? 'vWall = wall;' : ''}`,
        );
}

function fragmentShader(source: string, surface: Surface): string {
    return source
        .replace(
            '#include <common>',
            `#include <common>
            varying vec3 vWorld;
            ${surface === 'wall' ? 'varying vec3 vWall;' : ''}
            uniform sampler2D groundMap, lampMap, shadeMap;
            uniform float night, lamps;
            ${NOISE}`,
        )
        .replace(
            '#include <emissivemap_fragment>',
            `vec2 mapUv = ${MAP_UV};
            vec2 edge = min(mapUv, 1. - mapUv);
            float inside = smoothstep(0., .05, min(edge.x, edge.y));
            ${SURFACES[surface]}
            ${LAMPLIGHT}`,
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
    const { groundMap, lampMap, shadeMap, night, lamps } = uniforms;
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { groundMap, lampMap, shadeMap, night, lamps });
        shader.vertexShader = vertexShader(shader.vertexShader, surface === 'wall');
        shader.fragmentShader = fragmentShader(shader.fragmentShader, surface);
    };
    // Three.js would otherwise share one compiled shader between surfaces.
    material.customProgramCacheKey = () => surface;
    return material;
}
