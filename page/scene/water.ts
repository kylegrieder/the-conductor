import {
    BufferGeometry,
    DoubleSide,
    Float32BufferAttribute,
    Mesh,
    ShaderMaterial,
    ShapeUtils,
    type Vector2,
} from 'three';

import { LAMP_UV, type Uniforms } from './materials';

export interface WaterBody {
    readonly shore: readonly Vector2[];
    readonly islands: readonly (readonly Vector2[])[];
    readonly tint: Readonly<Record<'r' | 'g' | 'b', number>>;
}

function waterGeometry(bodies: readonly WaterBody[]): BufferGeometry {
    const positions: number[] = [];
    const index: number[] = [];
    const tints: number[] = [];
    for (const { tint, ...body } of bodies) {
        const first = positions.length / 3;
        const [shore, islands] = [[...body.shore], body.islands.map((island) => [...island])];
        // Triangulating can drop a repeated closing point, so the corners are read afterwards.
        const faces = ShapeUtils.triangulateShape(shore, islands);
        [shore, ...islands].flat().forEach(({ x, y }) => {
            positions.push(x, 0.035, y);
            tints.push(tint.r, tint.g, tint.b);
        });
        faces.flat().forEach((corner) => index.push(corner + first));
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('tint', new Float32BufferAttribute(tints, 3));
    geometry.setIndex(index);
    return geometry;
}

export function createWater(bodies: readonly WaterBody[], uniforms: Uniforms): Mesh {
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
    const water = new Mesh(waterGeometry(bodies), material);
    water.name = 'water';
    return water;
}
