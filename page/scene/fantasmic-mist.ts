import { Color, DoubleSide, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { SCREENS, type RiverScene } from './fantasmic-scenes';
import { glowing } from './wash';
import type { Moment } from './world-of-color-scenes';

// Sixty feet wide and thirty high, one in front of the stage and one to either side of it.
const [WIDE, HIGH] = [2.1, 1.15];
export const MISTS = [
    { x: -20.1, z: -30, turn: 0 },
    { x: -22.35, z: -30.5, turn: 0.75 },
    { x: -17.85, z: -30.3, turn: -0.7 },
] as const;

// Each gives how much of the second and third colours shows at a place on a screen.
const DRAWN = `
float dot2(vec2 p, vec2 at, float r) { return 1. - smoothstep(r - .03, r + .02, length(p - at)); }
vec2 stars(vec2 p) {
    vec2 q = p * 5. + vec2(0., seconds * .15), c = fract(q) - .5;
    float odd = fract(sin(dot(floor(q), vec2(12.98, 78.23))) * 43758.5);
    return vec2(.25 + .25 * sin(p.x * 3. + seconds * .4), max(0., 1. - length(c) * 5.) * step(.4, odd));
}
vec2 flowers(vec2 p) {
    vec2 drawn = vec2(0.);
    for (int i = -1; i <= 1; i++) {
        vec2 q = p - vec2(float(i) * .62, .5 + .08 * sin(float(i) * 2. + seconds * .4));
        float a = atan(q.y, q.x) + seconds * .15 * (i == 0 ? 1. : -1.), r = length(q);
        float petals = 1. - smoothstep(0., .04, r - .2 - .13 * abs(cos(a * 3.)));
        drawn = max(drawn, vec2(petals, dot2(q, vec2(0.), .08)));
    }
    return drawn;
}
vec2 eye(vec2 p) {
    vec2 q = p - vec2(0., .5);
    float lids = 1. - smoothstep(0., .05, abs(q.y) - .38 * (1. - q.x * q.x * 1.4));
    float iris = dot2(q, vec2(0.), .33);
    float slit = 1. - smoothstep(.03, .06, abs(q.x) + .12 * abs(q.y));
    return vec2(lids * (1. - iris), lids * iris * (1. - slit));
}
vec2 elephants(vec2 p) {
    vec2 q = vec2(abs(p.x) - .5, p.y - .1 - .05 * abs(sin(seconds * 1.4)));
    float body = max(dot2(q * vec2(1., 1.15), vec2(.1, .38), .23), dot2(q, vec2(-.16, .55), .15));
    float legs = step(abs(abs(q.x - .1) - .13), .05) * step(0., q.y) * step(q.y, .35);
    float trunk = 1. - smoothstep(.03, .06, abs(length(q - vec2(-.38, .55)) - .11) + step(.6, q.y) * .2);
    return vec2(max(max(body, legs), trunk), max(dot2(q, vec2(-.08, .57), .1), dot2(fract(p * 4.) - .5, vec2(0.), .1) * .4));
}
vec2 swirl(vec2 p) {
    vec2 q = p - vec2(0., .5);
    float r = length(q), turn = .5 + .5 * sin(atan(q.y, q.x) * 2. + r * 14. - seconds * 1.2);
    return vec2(smoothstep(.4, .8, turn), smoothstep(.85, 1., turn)) * (1. - smoothstep(.45, .75, r));
}
vec2 fish(vec2 p) {
    vec2 q = p * vec2(2.4, 4.) + vec2(seconds * .25, 0.);
    q.x += mod(floor(q.y), 2.) * .5;
    vec2 c = fract(q) - .5;
    float body = 1. - smoothstep(.8, 1., length(c * vec2(3.4, 5.5)));
    float tail = step(.2, c.x) * step(c.x, .4) * step(abs(c.y), (c.x - .2) * .9);
    return vec2(.25 + .25 * sin(p.y * 9. + sin(p.x * 4. + seconds)), max(body, tail));
}
vec2 storm(vec2 p) {
    float sea = .3 + .1 * sin(p.x * 5. + seconds) + .06 * sin(p.x * 11. - seconds * 1.4);
    vec2 q = vec2(abs(p.x - .1), p.y - .3);
    float tail = step(abs(q.y - .35 - q.x * .5 + q.x * q.x * .8), .07) * step(q.x, .42);
    float stem = step(q.x, .05 + .1 * max(.3 - q.y, 0.)) * step(q.y, .38);
    return vec2(1. - smoothstep(0., .05, p.y - sea), max(tail, stem) * step(sea, p.y));
}
vec2 clouds(vec2 p) {
    float n = sin(p.x * 3. + seconds * .2) + sin(p.y * 6. - p.x * 2. + 1.) + sin(p.x * 7. - seconds * .15 + p.y * 3.);
    return vec2(smoothstep(-.6, 1.6, n), smoothstep(1.4, 2.4, n) * .7);
}
vec2 mirror(vec2 p) {
    vec2 q = p - vec2(0., .5);
    float r = length(q * vec2(1.15, 1.));
    float face = 1. - smoothstep(.27, .3, length(q * vec2(1.35, 1.)));
    float eyes = 1. - smoothstep(.04, .07, length((vec2(abs(q.x), q.y) - vec2(.09, .07)) * vec2(1., 1.6)));
    float mouth = 1. - smoothstep(.02, .05, length((q + vec2(0., .13 + .01 * sin(seconds * 2.))) * vec2(.45, 1.)));
    return vec2(face * (1. - max(eyes, mouth)), smoothstep(.36, .39, r) * (1. - smoothstep(.46, .49, r)));
}
vec2 glare(vec2 p) {
    vec2 q = vec2(abs(p.x) - .32, p.y - .55);
    float lid = q.y - q.x * .55;
    float eyes = step(lid, .1) * (1. - smoothstep(.2, .24, length(q * vec2(.9, 1.3))));
    float wings = smoothstep(.4, .9, abs(sin(p.x * 6. + p.y * 3. * sign(p.x)))) * step(.55, abs(p.x)) * .5;
    return vec2(eyes * (1. - dot2(q, vec2(-.04, 0.), .06)), wings);
}
vec2 screenOf(int screen, vec2 p) {
    if (screen == 1) return stars(p);
    if (screen == 2) return flowers(p);
    if (screen == 3) return eye(p);
    if (screen == 4) return elephants(p);
    if (screen == 5) return swirl(p);
    if (screen == 6) return fish(p);
    if (screen == 7) return storm(p);
    if (screen == 8) return clouds(p);
    if (screen == 9) return mirror(p);
    return glare(p);
}`;

export function createMists() {
    const own = {
        seconds: { value: 0 },
        strength: { value: 0 },
        screen: { value: 0 },
        colours: { value: [new Color(), new Color(), new Color()] },
    };
    const material = new ShaderMaterial({
        ...glowing,
        side: DoubleSide,
        uniforms: own,
        vertexShader: `
            varying vec2 vPlace;
            void main() {
                vPlace = vec2(uv.x * 2. - 1., uv.y);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: `
            varying vec2 vPlace;
            uniform float seconds, strength;
            uniform int screen;
            uniform vec3 colours[3];
            ${DRAWN}
            void main() {
                // Spray that fans out from one nozzle, thinner and more broken towards its rim
                vec2 q = vec2(vPlace.x, vPlace.y * 1.02);
                float r = length(q), turn = atan(q.y, q.x);
                float streaks = .78 + .14 * sin(turn * 37. + seconds * 1.7) + .08 * sin(turn * 83. - seconds * 2.3);
                float edge = (1. - smoothstep(.62, 1., r)) * streaks;
                vec2 drawn = clamp(screenOf(screen, vPlace), 0., 1.);
                vec3 colour = mix(mix(colours[0] * .35, colours[1], drawn.x), colours[2] * 1.2, drawn.y);
                gl_FragColor = vec4(colour * edge * strength * .85, 1.);
            }`,
    });
    const sheets = MISTS.map(({ x, z, turn }) =>
        new PlaneGeometry(WIDE, HIGH).rotateY(turn).translate(x, 0.05 + HIGH / 2, z),
    );
    const object = new Mesh(mergeGeometries(sheets), material);
    object.name = 'mist screens';
    return {
        object,
        // One picture fades out before the next fades in, because only one can be drawn at once
        move({ scene, before, mix }: Moment<RiverScene>, seconds: number) {
            const same = before?.screen === scene.screen;
            const from = !same && mix < 0.5 ? before : scene;
            object.visible = from !== undefined && from.screen !== 'none';
            if (!from) return;
            own.seconds.value = seconds;
            own.strength.value = same ? 1 : Math.abs(mix * 2 - 1);
            own.screen.value = SCREENS.indexOf(from.screen);
            own.colours.value.forEach((colour, i) => colour.set(from.colours[i] ?? '#000000'));
        },
    };
}
