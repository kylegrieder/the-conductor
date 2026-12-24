import {
    AdditiveBlending,
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    Points,
    ShaderMaterial,
    Vector3,
    Vector4,
} from 'three';

import type { ResortMap } from '../map/types';
import type { Uniforms } from './materials';
import { between, pick, type Random } from './random';

const BURSTS = 10;
const SPARKS = 150;
const GAP = 0.32;
const LASTS = 2.6;
const COLOURS = ['#ffd257', '#ff5f6d', '#6fc3ff', '#ffffff', '#b98cff', '#7dffa8'] as const;

export interface Fireworks {
    readonly object: Points;
    // Adds bursts to the queue, which go off one after another.
    launch(count: number): void;
    move(step: number, showing: boolean): void;
}

function sparks(random: Random): BufferGeometry {
    const [directions, places]: [number[], number[]] = [[], []];
    for (let burst = 0; burst < BURSTS; burst++) {
        for (let spark = 0; spark < SPARKS; spark++) {
            const up = between(random, -1, 1);
            const turn = between(random, 0, Math.PI * 2);
            const flat = Math.sqrt(1 - up * up) * between(random, 0.86, 1);
            directions.push(Math.cos(turn) * flat, up, Math.sin(turn) * flat);
            places.push(burst, random());
        }
    }
    return new BufferGeometry()
        .setAttribute('position', new Float32BufferAttribute(directions, 3))
        .setAttribute('place', new Float32BufferAttribute(places, 2));
}

function sparkMaterial(
    pointSize: Uniforms['pointSize'],
    bursts: readonly Vector4[],
    colours: readonly Vector3[],
): ShaderMaterial {
    return new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { pointSize, bursts: { value: bursts }, colours: { value: colours } },
        vertexShader: `
            attribute vec2 place;
            varying vec3 vColour;
            uniform float pointSize;
            uniform vec4 bursts[${BURSTS}];
            uniform vec3 colours[${BURSTS}];
            void main() {
                int which = int(place.x + .5);
                vec4 burst = bursts[which];
                float age = burst.w / ${LASTS.toFixed(1)};
                vec3 world = burst.xyz + position * 7.5 * (1. - exp(-burst.w * 2.6));
                world.y -= burst.w * burst.w * .55;
                float fade = pow(max(1. - age, 0.), 1.4);
                float twinkle = .6 + .4 * sin(burst.w * 24. + place.y * 40.) * step(.35, age);
                vColour = mix(vec3(1.), colours[which], min(age * 5., 1.)) * fade * twinkle * 3.2;
                vec4 view = modelViewMatrix * vec4(world, 1.);
                gl_Position = age < 1. ? projectionMatrix * view : vec4(0., 0., -2., 1.);
                gl_PointSize = clamp(.6 * pointSize / -view.z, 1.6, 16.);
            }`,
        fragmentShader: `
            varying vec3 vColour;
            void main() {
                float r = length(gl_PointCoord - .5) * 2.;
                gl_FragColor = vec4(vColour * pow(max(1. - r, 0.), 1.5), 1.);
            }`,
    });
}

export function createFireworks(
    map: ResortMap,
    { pointSize }: Uniforms,
    random: Random,
): Fireworks {
    const [castleX, castleZ] = map.landmarks.castle;
    // Each holds where a burst is and how many seconds ago it went off.
    const bursts = Array.from({ length: BURSTS }, () => new Vector4(0, 0, 0, LASTS));
    const colours = bursts.map(() => new Vector3());
    const material = sparkMaterial(pointSize, bursts, colours);
    const object = new Points(sparks(random), material);
    object.frustumCulled = false;
    object.visible = false;
    let [waiting, next, untilNext] = [0, 0, 0];

    function burst(): void {
        const at = bursts[next];
        at?.set(
            castleX + between(random, -9, 9),
            between(random, 13, 21),
            castleZ - between(random, 6, 14),
            0,
        );
        const { r, g, b } = new Color(pick(random, COLOURS));
        colours[next]?.set(r, g, b);
        next = (next + 1) % BURSTS;
    }

    return {
        object,
        launch(count) {
            waiting = Math.max(waiting, count);
        },
        move(step, showing) {
            if (showing) waiting = Math.max(waiting, 1);
            untilNext -= step;
            if (waiting > 0 && untilNext <= 0) {
                waiting--;
                untilNext = GAP;
                burst();
            }
            for (const each of bursts) each.w += step;
            object.visible = bursts.some(({ w }) => w < LASTS);
        },
    };
}
