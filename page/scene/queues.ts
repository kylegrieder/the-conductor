import {
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    Points,
    ShaderMaterial,
    type Object3D,
} from 'three';

import { unpackQueues, type Spot } from '../map/packed-queues';
import packed from '../map/queues.json';
import type { ResortMap } from '../map/types';
import type { RideLook } from '../../shared/park-now';
import type { Uniforms } from './materials';
import { CLOTHES, PERSON_COVER, PERSON_DOT, PERSON_LIGHT } from './people';

export interface Queues {
    readonly object: Object3D;
    show(looks: readonly RideLook[]): void;
}

// Somebody whose place ahead is further off waits for the gap to be taken up out of sight.
const NEXT_PLACE = 0.25;
const PACE = 0.45;

interface Place {
    readonly here: Spot;
    readonly ahead: Spot;
    readonly ride: number;
    readonly order: number;
}

function placesIn(map: ResortMap): readonly Place[] {
    const lines = unpackQueues(packed);
    return map.rides.flatMap(({ id }, ride) => {
        const line = lines.get(id) ?? [];
        return line.map((here, order) => {
            const next = line[order - 2] ?? here;
            const near = Math.hypot(next[0] - here[0], next[1] - here[1]) < NEXT_PLACE;
            return { here, ahead: near ? next : here, ride, order };
        });
    });
}

// One figure for each minute of wait up to 90, two by two along the path beside the ride.
export function createQueues(map: ResortMap, uniforms: Uniforms): Queues {
    const places = placesIn(map);
    const geometry = new BufferGeometry();
    const put = (name: string, size: number, values: number[]) =>
        geometry.setAttribute(name, new Float32BufferAttribute(values, size));
    put(
        'position',
        3,
        places.flatMap(({ here: [x, z] }) => [x, 0.16, z]),
    );
    put(
        'ahead',
        2,
        places.flatMap(({ ahead }) => ahead),
    );
    put(
        'place',
        2,
        places.flatMap(({ ride, order }) => [ride, order]),
    );
    const waits = { value: map.rides.map(() => 0) };
    const clothes = { value: CLOTHES.map((colour) => new Color(colour)) };
    const { pointSize, guestCap, ambient, sunColour, lampMap, lateMap, night, lamps, rain } =
        uniforms;
    const material = new ShaderMaterial({
        uniforms: {
            time: uniforms.moving,
            pointSize,
            guestCap,
            ambient,
            sunColour,
            lampMap,
            lateMap,
            rain,
            night,
            lamps,
            waits,
            clothes,
        },
        vertexShader: `
            attribute vec2 ahead, place;
            varying vec3 vColour;
            uniform float time, pointSize, guestCap;
            uniform float waits[${map.rides.length}];
            uniform vec3 clothes[${CLOTHES.length}];
            ${PERSON_LIGHT}
            ${PERSON_COVER}
            void main() {
                float turns = time * ${PACE} + place.x * .37;
                float row = floor(place.y * .5);
                float lane = place.y - row * 2.;
                // Each row waits a moment longer than the one in front before it moves up.
                float forward = smoothstep(.5, .8, fract(turns) + .2 * fract(row * .31));
                float shown = step(place.y + .5, waits[int(place.x + .5)]);
                vec3 world = vec3(mix(position.xz, ahead, forward), position.y).xzy;
                vec4 view = modelViewMatrix * vec4(world, 1.);
                // Colours move up with the line, so each figure keeps its own.
                float who = mod(row + floor(turns), 97.);
                int colour = int(mod(floor(who * who * .37) + lane * 2. + place.x, ${CLOTHES.length}.));
                float wide = 1.;
                vColour = personLight(covered(clothes[colour], who + lane * .31 + place.x * .17, wide), world) * 1.3;
                vSkin *= 1.3;
                gl_Position = shown > .5 && isSeen(view.z, place.x + place.y * .37) ? projectionMatrix * view : vec4(0., 0., -2., 1.);
                gl_PointSize = personSize(view.z) * wide;
            }`,
        fragmentShader: PERSON_DOT,
    });
    const object = new Points(geometry, material);
    object.frustumCulled = false;
    return {
        object,
        show(looks) {
            const known = new Map(looks.map((look) => [look.id, look]));
            waits.value = map.rides.map(({ id }) => {
                const look = known.get(id);
                return look?.kind === 'wait' ? look.minutes : 0;
            });
        },
    };
}
