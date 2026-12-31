import {
    AdditiveBlending,
    BufferGeometry,
    Float32BufferAttribute,
    Points,
    ShaderMaterial,
} from 'three';

import { LIGHT_HOURS } from './light-hours';
import { lampsOn, type Uniforms } from './materials';

interface GlowOptions {
    readonly size: number;
    readonly strength: number;
    // Lamps at homes, each of which goes out at a bedtime of its own.
    readonly atHome?: boolean;
}

export function createGlow(
    positions: readonly number[],
    colours: readonly number[],
    { size, strength, atHome = false }: GlowOptions,
    { pointSize, night, lamps, awake, lateMap }: Uniforms,
): Points {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    const material = new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
            ...{ pointSize, night, lamps, awake, lateMap },
            ...{ size: { value: size }, strength: { value: strength } },
        },
        vertexShader: `
            attribute vec3 color;
            varying vec3 vColour;
            uniform float pointSize, night, lamps, size, strength;
            uniform sampler2D lateMap;
            ${atHome ? LIGHT_HOURS : ''}
            void main() {
                vColour = color * night * (.05 + .95 * ${lampsOn('position.xz')}) * strength${atHome ? ' * roomLit(position.xz)' : ''};
                vec4 view = modelViewMatrix * vec4(position, 1.);
                gl_Position = projectionMatrix * view;
                gl_PointSize = clamp(size * pointSize / -view.z, 1.2, 34.) * step(.004, night);
            }`,
        fragmentShader: `
            varying vec3 vColour;
            void main() {
                float r = length(gl_PointCoord - .5) * 2.;
                gl_FragColor = vec4(vColour * pow(max(1. - r, 0.), 1.7), 1.);
            }`,
    });
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    return points;
}
