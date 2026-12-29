import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';

import type { Sky } from './astronomy';
import type { Light } from './light';
import type { Uniforms } from './materials';

const FRAGMENT = `
varying vec3 vDirection;
uniform vec3 zenith, horizon, sunDirection, sunGlow, moonDirection;
uniform float starlight, moonlight, coarse;
float hash(vec3 q) { return fract(sin(dot(q, vec3(12.9, 78.2, 37.7))) * 43758.5); }
void main() {
    vec3 d = normalize(vDirection);
    vec3 colour = mix(horizon, zenith, pow(clamp(d.y, 0., 1.), .42));
    float s = max(dot(d, sunDirection), 0.);
    colour += sunGlow * (pow(s, 900.) * 8. + pow(s, 14.) * .1);
    vec3 star = floor(d * 190.);
    colour += step(.9975, hash(star)) * hash(star + 1.) * starlight * smoothstep(.03, .3, d.y);
    float m = dot(d, moonDirection);
    colour += vec3(.95, .95, .85) * (smoothstep(.99955, .9997, m) * 1.6 + pow(max(m, 0.), 500.) * .12) * moonlight;
    // Scatters the coarser steps, which would otherwise show as faint bands across the sky.
    float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    colour *= 1. + coarse * grain * vec3(.0156, .0156, .0312);
    gl_FragColor = vec4(colour, 1.);
}`;

export function createSkyDome({ zenith, horizon, sunDirection, coarse }: Uniforms) {
    const own = {
        sunGlow: { value: new Color() },
        moonDirection: { value: new Vector3() },
        moonlight: { value: 0 },
        starlight: { value: 0 },
    };
    const material = new ShaderMaterial({
        name: 'sky',
        side: BackSide,
        depthWrite: false,
        uniforms: { zenith, horizon, sunDirection, coarse, ...own },
        vertexShader: `
            varying vec3 vDirection;
            void main() {
                vDirection = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: FRAGMENT,
    });
    return {
        object: new Mesh(new SphereGeometry(700, 40, 24), material),
        show({ sun, moon }: Sky, light: Light, clear: number): void {
            own.sunGlow.value
                .setRGB(...light.sunColour)
                .multiplyScalar(sun.altitude > 0.6 ? clear : 0);
            own.moonDirection.value.set(...moon.direction);
            own.moonlight.value = moon.altitude > 0 ? light.night * moon.lit * clear : 0;
            own.starlight.value = light.night * clear;
        },
    };
}
