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
export interface FireworksStyle {
    readonly colours: readonly [string, ...string[]];
    // The share that go up as a fan of comets instead of bursting in a ball.
    readonly comets: number;
}
const USUAL: FireworksStyle = {
    colours: ['#ffd257', '#ff5f6d', '#6fc3ff', '#ffffff', '#b98cff', '#7dffa8'],
    comets: 0.15,
};

export interface Fireworks {
    readonly object: Points;
    // Adds bursts to the queue, which go off one after another.
    launch(count: number): void;
    move(step: number, showing: boolean, style?: FireworksStyle): void;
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
    fans: readonly number[],
): ShaderMaterial {
    return new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: {
            pointSize,
            bursts: { value: bursts },
            colours: { value: colours },
            fans: { value: fans },
        },
        vertexShader: `
            attribute vec2 place;
            varying vec3 vColour;
            uniform float pointSize;
            uniform vec4 bursts[${BURSTS}];
            uniform vec3 colours[${BURSTS}];
            uniform float fans[${BURSTS}];
            // Eleven comets that climb side by side and arch over, each with its tail behind it
            vec3 comet(vec3 from, float since) {
                float which = floor(place.y * 10.99) - 5.;
                vec3 way = vec3(which * .62, 6.6 - abs(which) * .22, position.z * .12);
                return from + way * since * 1.5 - vec3(0., since * since * 1.75, 0.);
            }
            void main() {
                int which = int(place.x + .5);
                vec4 burst = bursts[which];
                float age = burst.w / ${LASTS.toFixed(1)};
                vec3 world = burst.xyz + position * 7.5 * (1. - exp(-burst.w * 2.6));
                world.y -= burst.w * burst.w * .55;
                float fade = pow(max(1. - age, 0.), 1.4);
                if (fans[which] > .5) {
                    float since = max(burst.w - abs(position.y) * .35, 0.);
                    world = comet(burst.xyz, since);
                    // Dark until they have parted, or together they would flash
                    fade *= smoothstep(.15, .6, since);
                }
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
    const fans = bursts.map(() => 0);
    const material = sparkMaterial(pointSize, bursts, colours, fans);
    const object = new Points(sparks(random), material);
    object.frustumCulled = false;
    object.visible = false;
    let [waiting, next, untilNext] = [0, 0, 0];
    let look = USUAL;

    function burst(): void {
        const at = bursts[next];
        const fan = random() < look.comets;
        fans[next] = fan ? 1 : 0;
        at?.set(
            castleX + between(random, -9, 9) * (fan ? 0.35 : 1),
            fan ? 1.5 : between(random, 13, 21),
            castleZ - between(random, 6, 14),
            0,
        );
        const { r, g, b } = new Color(pick(random, look.colours));
        colours[next]?.set(r, g, b);
        next = (next + 1) % BURSTS;
    }

    return {
        object,
        launch(count) {
            waiting = Math.max(waiting, count);
        },
        move(step, showing, style = USUAL) {
            look = style;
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
