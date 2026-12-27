import { type BufferGeometry, Mesh, ShaderMaterial, SphereGeometry } from 'three';

import type { Uniforms } from '../materials';
import { createPieces, type Put } from '../pieces';
import { smallworld } from '../small-world';
import type { Frame } from './kit';

// How long the bulbs shine, and how long the pictures that take their place are thrown on the wall.
export const [BULBS_FOR, PICTURES_FOR] = [24, 30] as const;
const FADE = 1.5;

// From 0, while the bulbs are lit, to 1, while the wall is a screen.
export function screenAt(seconds: number): number {
    const into = seconds % (BULBS_FOR + PICTURES_FOR);
    const rise = (into - BULBS_FOR) / FADE;
    const fall = (BULBS_FOR + PICTURES_FOR - into) / FADE;
    return Math.min(1, Math.max(0, Math.min(rise, fall)));
}

const PICTURES = `
varying vec3 vAt;
varying float vFront;
uniform float time, night, lamps, screen;
void main() {
    float into = mod(time, ${(BULBS_FOR + PICTURES_FOR).toFixed(1)}) - ${BULBS_FOR.toFixed(1)};
    float show = floor(into / 10.);
    vec2 at = vAt.xy;
    vec3 colour;
    if (show < 1.) {
        // Red and gold ornaments that rise
        vec2 cell = vec2(at.x * 2.2, at.y * 2.2 - time * .25), f = fract(cell) - .5;
        float odd = mod(floor(cell.x) + floor(cell.y), 2.);
        float ball = 1. - smoothstep(.3, .36, length(f)), ring = 1. - smoothstep(.02, .05, abs(length(f) - .42));
        colour = mix(vec3(.28, .05, .02), odd > .5 ? vec3(1., .16, .08) : vec3(1., .7, .18), ball) + ring * vec3(.8, .5, .1);
    } else if (show < 2.) {
        // Great swirls
        vec2 p = at - vec2(0., .9);
        float turn = atan(p.y, p.x) * 3. + length(p) * 7. - time * 1.6;
        colour = mix(vec3(.05, .75, .25), vec3(.1, .25, 1.), .5 + .5 * sin(turn));
        colour = mix(colour, vec3(1., .75, .1), smoothstep(.75, 1., sin(turn * 2. + 1.)));
    } else {
        // Candy stripes under falling flakes
        float stripe = smoothstep(-.15, .15, sin((at.x + at.y) * 9. - time * 1.2));
        colour = mix(vec3(.85, .08, .1), vec3(.9), stripe);
        vec2 cell = vec2(at.x * 5., at.y * 5. + time * .8);
        colour = mix(colour, vec3(.35, .7, 1.), 1. - smoothstep(.1, .2, length(fract(cell) - .5)));
    }
    float change = abs(fract(into / 10.) - .5) * 2.;
    gl_FragColor = vec4(colour * .9, vFront * screen * night * lamps * .84 * (1. - smoothstep(.9, 1., change)));
}`;

// Light thrown on the front of the small world, which takes turns with its bulbs.
export function createProjections(
    frame: Frame,
    uniforms: Uniforms,
): Mesh<BufferGeometry, ShaderMaterial> {
    const { time, night, lamps } = uniforms;
    const pieces = createPieces();
    const at = pieces.group(0, 0);
    const wall: Put = (shape, ...rest) => {
        if (!(shape instanceof SphereGeometry)) at(shape, ...rest);
    };
    smallworld(wall);
    const plain = pieces.build(uniforms);
    [plain.material].flat().forEach((material) => material.dispose());
    const material = new ShaderMaterial({
        name: 'projection',
        transparent: true,
        depthWrite: false,
        // The same wall is already there, so its light is drawn a hair nearer
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: { time, night, lamps, screen: { value: 0 } },
        vertexShader: `
            varying vec3 vAt;
            varying float vFront;
            void main() {
                vAt = position;
                vFront = smoothstep(0., .3, normal.z);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: PICTURES,
    });
    const picture = new Mesh(plain.geometry, material);
    picture.name = 'projections';
    picture.position.set(frame.x, 0, frame.z);
    picture.rotation.y = frame.turn;
    return picture;
}
