import { AdditiveBlending, Color, Mesh, ShaderMaterial, type BufferGeometry } from 'three';

import { blend, PATTERNS, type CastlePattern } from './castle-scenes';

interface Painted {
    readonly colours: readonly [string, string, string];
    readonly pattern: CastlePattern;
}
export interface Washing {
    readonly scene: Painted;
    readonly before: Painted;
    readonly change: number;
    readonly strength: number;
}

export const glowing = {
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
} as const;

// Each picture takes a place on the wall and gives how much of the second and third colours show.
export const PICTURES = `
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec2 pictureOf(int picture, vec2 p, float t) {
    if (picture == 0) {
        float n = noise(p * 2.2 + vec2(t * .12, 0.));
        return vec2(smoothstep(.45, .7, n), smoothstep(.62, .85, noise(p * 3.1 - t * .1)));
    }
    if (picture == 1) {
        vec2 q = p * 4.5 + .25 * vec2(sin(p.y * 5.), sin(p.x * 4.));
        vec2 c = fract(q) - .5;
        float lit = step(.35, hash(floor(q)));
        float pane = (1. - smoothstep(.2, .26, max(abs(c.x) * 1.3, abs(c.y)))) * lit;
        return vec2(pane, smoothstep(.36, .42, abs(c.y)) * .4);
    }
    if (picture == 2) {
        float w = .5 + .5 * sin(p.y * 7. + sin(p.x * 3. + t * .5) * 1.6 - t * .7);
        return vec2(w * w, smoothstep(.85, 1., .5 + .5 * sin(p.y * 7. + p.x * 2. - t * .5)));
    }
    if (picture == 3) {
        float f = noise(vec2(p.x * 5., p.y * 2.2 - t * 1.1)) + .5 - p.y * .28;
        return vec2(smoothstep(.55, .8, f), smoothstep(.95, 1.15, f));
    }
    if (picture == 4) {
        vec2 q = p * 6. + vec2(0., t * .2), c = fract(q) - .5;
        float size = hash(floor(q));
        float s = max(0., 1. - length(c) * 7.) * step(.55, size) * (.6 + .4 * sin(t * 1.2 + size * 40.));
        return vec2(smoothstep(.4, .8, noise(p * 1.4 + t * .05)) * .7, s);
    }
    vec2 c = abs(fract(p * 3.2) - .5);
    float line = smoothstep(.38, .44, max(c.x, c.y));
    float across = smoothstep(.46, .5, abs(fract((p.x + p.y) * 1.6 + t * .06) - .5) + .02);
    return vec2(line, across);
}`;

// Coloured light and slow patterns, thrown on something that is already drawn.
export function createWash(geometry: BufferGeometry, name: string) {
    const own = {
        seconds: { value: 0 },
        strength: { value: 0 },
        change: { value: 1 },
        picture: { value: 0 },
        before: { value: 0 },
        colours: { value: [new Color(), new Color(), new Color()] },
    };
    const material = new ShaderMaterial({
        ...glowing,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
        uniforms: own,
        vertexShader: `
            varying vec3 vWorld;
            varying vec3 vNormal;
            void main() {
                vec4 world = modelMatrix * vec4(position, 1.);
                vWorld = world.xyz;
                vNormal = normal;
                gl_Position = projectionMatrix * viewMatrix * world;
            }`,
        fragmentShader: `
            varying vec3 vWorld;
            varying vec3 vNormal;
            uniform float seconds, strength, change;
            uniform int picture, before;
            uniform vec3 colours[3];
            ${PICTURES}
            void main() {
                vec3 n = normalize(vNormal);
                // Thrown from in front, to the south, and from lamps on the ground at the sides
                float faces = .3 + .7 * clamp(n.z * .8 + abs(n.x) * .45, 0., 1.);
                vec2 at = vec2(vWorld.x + vWorld.z * .4, vWorld.y);
                vec2 drawn = mix(pictureOf(before, at, seconds), pictureOf(picture, at, seconds), change);
                vec3 colour = mix(colours[0] * .55, colours[1], clamp(drawn.x, 0., 1.));
                colour = mix(colour, colours[2] * 1.3, clamp(drawn.y, 0., 1.));
                gl_FragColor = vec4(colour * faces * strength * .85, 1.);
            }`,
    });
    const object = new Mesh(geometry, material);
    object.name = name;
    return {
        object,
        move({ scene, before, change, strength }: Washing, seconds: number) {
            own.seconds.value = seconds;
            own.strength.value = strength;
            own.change.value = change;
            own.picture.value = PATTERNS.indexOf(scene.pattern);
            own.before.value = PATTERNS.indexOf(before.pattern);
            own.colours.value.forEach((colour, i) =>
                blend(before.colours[i] ?? '#000', scene.colours[i] ?? '#000', change, colour),
            );
        },
    };
}
