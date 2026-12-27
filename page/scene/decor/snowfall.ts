import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial } from 'three';

import type { Uniforms } from '../materials';
import { createRandom } from '../random';

const HIGH = 3.6;
// Where it snows on winter evenings: Main Street, the castle and the lawn before the small world.
const FALLS = [
    { west: -1.6, east: 2.4, north: -28.5, south: -11, flakes: 620 },
    { west: -4, east: 5, north: -42.5, south: -34, flakes: 420 },
    { west: 6.5, east: 15.5, north: -61, south: -55.5, flakes: 380 },
] as const;

export function createSnowfall({ time, night, lamps, pointSize }: Uniforms): Points {
    const random = createRandom(41);
    const places = FALLS.flatMap(({ west, east, north, south, flakes }) =>
        Array.from({ length: flakes }, () => [
            west + random() * (east - west),
            random() * HIGH,
            north + random() * (south - north),
        ]).flat(),
    );
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(places, 3));
    const material = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { time, night, lamps, pointSize },
        vertexShader: `
            uniform float time, night, lamps, pointSize;
            varying float vShown;
            void main() {
                float seed = fract(position.x * 7.3 + position.z * 3.1);
                vec3 at = position;
                at.y = mod(position.y - time * (.16 + .1 * seed), ${HIGH.toFixed(1)});
                at.x += sin(time * .7 + seed * 40.) * .09;
                at.z += cos(time * .5 + seed * 60.) * .09;
                // Where nothing may move, time never starts, and flakes that hang in the air look like dirt
                float dark = night * lamps * step(.001, time);
                vShown = dark * smoothstep(0., .25, at.y) * (1. - smoothstep(${(HIGH - 0.6).toFixed(1)}, ${HIGH.toFixed(1)}, at.y));
                vec4 view = modelViewMatrix * vec4(at, 1.);
                gl_Position = projectionMatrix * view;
                gl_PointSize = clamp(.07 * pointSize / -view.z, 1., 9.) * step(.02, dark);
            }`,
        fragmentShader: `
            varying float vShown;
            void main() {
                float r = length(gl_PointCoord - .5) * 2.;
                gl_FragColor = vec4(vec3(.86, .92, 1.), vShown * .8 * (1. - smoothstep(.3, 1., r)));
            }`,
    });
    const flakes = new Points(geometry, material);
    flakes.name = 'snowfall';
    // They move in the shader, which the computer's own check of what is in view cannot see
    flakes.frustumCulled = false;
    return flakes;
}
