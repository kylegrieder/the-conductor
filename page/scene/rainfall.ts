import {
    DoubleSide,
    InstancedBufferAttribute,
    InstancedBufferGeometry,
    Float32BufferAttribute,
    Mesh,
    ShaderMaterial,
    Vector3,
    type Camera,
} from 'three';

import type { Uniforms } from './materials';
import { createRandom } from './random';

const DROPS = 3600;
// Seconds a drop takes to cross the space that it falls through.
const FALL_SECONDS = 0.9;
const [NEAREST, FURTHEST] = [5, 120];

// The rain falls through a box that follows the camera, and what leaves one side enters the other.
const VERTEX = `
attribute vec4 drop;
uniform vec3 middle, passed;
uniform float reach, fallen, rain, pointSize;
varying float vShown;
void main() {
    // Every speed is a whole number of tenths, so that the drops meet up again where fallen starts over.
    vec3 slope = vec3(.12, -1., .05);
    vec3 place = fract(drop.xyz + slope * fallen * (.8 + .1 * floor(drop.w * 5.)) - passed) - .5;
    vec3 world = place * reach + middle;
    vec4 low = viewMatrix * vec4(world, 1.);
    vec4 high = viewMatrix * vec4(world - slope * reach * .045 * (.6 + .8 * drop.w), 1.);
    vec4 view = mix(low, high, position.y);
    vec2 along = high.xy / -high.z - low.xy / -low.z;
    vec2 side = normalize(vec2(-along.y, along.x) + 1e-5);
    view.xy += side * position.x * -view.z / pointSize * .8;
    vec3 off = abs(place);
    float edge = max(off.x, max(off.y, off.z));
    vShown = smoothstep(.04, .2, length(low.xyz) / reach) * (1. - smoothstep(.38, .5, edge))
        * step(drop.w, .15 + .85 * rain) * smoothstep(0., .1, rain) * (1. - position.y * .7);
    gl_Position = vShown > 0. && low.z < -.1 && high.z < -.1 ? projectionMatrix * view : vec4(0., 0., -2., 1.);
}`;

const FRAGMENT = `
uniform vec3 horizon;
varying float vShown;
void main() {
    gl_FragColor = vec4(horizon * .8 + vec3(.09, .1, .12), vShown * .42);
}`;

export interface View {
    readonly camera: Camera;
    // How far from the camera the rain can be seen.
    readonly reach: number;
}

export interface Rainfall {
    readonly object: Mesh;
    move(seconds: number, view: View): void;
}

export function createRainfall({ rain, pointSize, horizon }: Uniforms): Rainfall {
    const random = createRandom(29);
    const geometry = new InstancedBufferGeometry();
    const corners = [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0];
    geometry.setAttribute('position', new Float32BufferAttribute(corners, 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const drops = Float32Array.from({ length: DROPS * 4 }, random);
    geometry.setAttribute('drop', new InstancedBufferAttribute(drops, 4));
    const own = {
        middle: { value: new Vector3() },
        passed: { value: new Vector3() },
        reach: { value: 1 },
        fallen: { value: 0 },
    };
    const material = new ShaderMaterial({
        name: 'rain',
        uniforms: { rain, pointSize, horizon, ...own },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
    });
    const object = new Mesh(geometry, material);
    object.name = 'rain';
    object.frustumCulled = false;
    object.renderOrder = 6;
    const [ahead, before] = [new Vector3(), new Vector3()];
    return {
        object,
        move(seconds, { camera, reach }) {
            const { middle, passed, fallen } = own;
            own.reach.value = Math.min(Math.max(reach, NEAREST), FURTHEST);
            fallen.value = (fallen.value + seconds / FALL_SECONDS) % 1000;
            camera.getWorldDirection(ahead).multiplyScalar(own.reach.value * 0.45);
            before.copy(middle.value);
            middle.value.copy(camera.position).add(ahead);
            // Added up as the camera goes, because dividing its whole place would slide the rain in a zoom.
            passed.value.addScaledVector(before.sub(middle.value), -1 / own.reach.value);
            for (const axis of ['x', 'y', 'z'] as const) passed.value[axis] %= 1;
        },
    };
}
