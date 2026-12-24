import {
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    Points,
    ShaderMaterial,
    type Object3D,
} from 'three';

import type { ResortMap } from '../map/types';
import type { RideLook } from '../../shared/park-now';
import type { Uniforms } from './materials';
import { CLOTHES, PERSON_DOT, PERSON_LIGHT } from './people';
import {
    QUEUE_GROWTH,
    QUEUE_START,
    QUEUE_TURN,
    queueSlots,
    queueSpots,
    standingRoom,
} from './queue-spots';
import { pick, type Random } from './random';

export interface Queues {
    readonly object: Object3D;
    show(looks: readonly RideLook[]): void;
}

// One figure for each minute of wait up to 90, winding outward beside the ride.
export function createQueues(map: ResortMap, uniforms: Uniforms, random: Random): Queues {
    const spots = queueSpots(map);
    const room = standingRoom(map);
    const slots = map.rides.flatMap(({ id, x: rideX, z: rideZ }, ride) => {
        const [x, z] = spots.get(id) ?? [rideX, rideZ];
        return queueSlots(room([x, z]), [x, z]).map((slot, order) => ({ x, z, ride, order, slot }));
    });
    const geometry = new BufferGeometry();
    const put = (name: string, size: number, values: number[]) =>
        geometry.setAttribute(name, new Float32BufferAttribute(values, size));
    put(
        'position',
        3,
        slots.flatMap(({ x, z }) => [x, 0.16, z]),
    );
    put(
        'place',
        3,
        slots.flatMap(({ ride, order, slot }) => [ride, order, slot]),
    );
    put(
        'color',
        3,
        slots.flatMap(() => new Color(pick(random, CLOTHES)).toArray()),
    );
    const waits = { value: map.rides.map(() => 0) };
    const { time, pointSize, ambient, sunColour, lampMap, night, lamps } = uniforms;
    const material = new ShaderMaterial({
        uniforms: { time, pointSize, ambient, sunColour, lampMap, night, lamps, waits },
        vertexShader: `
            attribute vec3 place;
            attribute vec3 color;
            varying vec3 vColour;
            uniform float time, pointSize;
            uniform float waits[${map.rides.length}];
            ${PERSON_LIGHT}
            void main() {
                float along = place.z - fract(time * .45);
                float shown = step(place.y + .5, waits[int(place.x + .5)]);
                vec2 around = vec2(cos(along * ${QUEUE_TURN}), sin(along * ${QUEUE_TURN}))
                    * (${QUEUE_START} + along * ${QUEUE_GROWTH});
                vec3 world = position + vec3(around.x, 0., around.y);
                vec4 view = modelViewMatrix * vec4(world, 1.);
                vColour = personLight(color, world) * 1.3;
                gl_Position = shown > .5 ? projectionMatrix * view : vec4(0., 0., -2., 1.);
                gl_PointSize = clamp(.16 * pointSize / -view.z, 1.6, 10.);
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
