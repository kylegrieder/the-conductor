import {
    BufferAttribute,
    BufferGeometry,
    DataTexture,
    FloatType,
    Points,
    RGBAFormat,
    ShaderMaterial,
    type Object3D,
} from 'three';

import type { RideLook } from '../../shared/park-now';
import type { Amounts, CrowdPlan, Place, Stop } from './crowd-plan';
import { pullOf, type NearRide } from './crowd-pull';
import { MAKE_WAY } from './make-way';
import type { Uniforms } from './materials';
import { PERSON_COVER, PERSON_DOT, PERSON_LIGHT } from './people';
import { RAISED_AT } from './raised-ways';
import { STEP_ASIDE } from './step-aside';
import { STOPS } from './trips';

export interface Crowd {
    readonly object: Object3D;
    // Waits, where they are known, gather each park's guests around its busier rides.
    setAmount(amounts: Amounts, looks?: readonly RideLook[]): void;
    showing(): Amounts;
}

// Added to a stop's crowding when the walk that starts there keeps to the ground below a deck.
const UNDER = 2;

export const CROWD_VERTEX = `
attribute vec4 gait;
attribute vec3 color;
varying vec3 vColour;
uniform float time, pointSize, guestCap;
uniform highp sampler2D trips;
${PERSON_LIGHT}
${PERSON_COVER}
${RAISED_AT}
${STEP_ASIDE}
${MAKE_WAY}
void main() {
    float along = fract(gait.x + time * gait.y);
    int trip = int(gait.w + .5);
    // Finds the last stop already passed, by halving.
    int stop = 0;
    for (int jump = ${STOPS / 2}; jump > 0; jump /= 2)
        if (texelFetch(trips, ivec2(stop + jump, trip), 0).z <= along) stop += jump;
    vec4 from = texelFetch(trips, ivec2(stop, trip), 0);
    vec4 to = texelFetch(trips, ivec2(min(stop + 1, ${STOPS - 1}), trip), 0);
    float share = clamp((along - from.z) / max(to.z - from.z, .00001), 0., 1.);
    vec2 at = mix(from.xy, to.xy, share);
    vec3 aside = stepAside(at), way = makeWay(aside.xy);
    at = way.xy;
    float under = step(${UNDER - 0.5}, from.w);
    float crowding = mix(from.w - under * ${UNDER}., to.w - step(${UNDER - 0.5}, to.w) * ${UNDER}., share);
    vec3 world = vec3(at.x, (1. - under) * raisedAt(at) + .12 + .006 * abs(sin(time * 5. + gait.x * 60.)), at.y);
    vec4 view = modelViewMatrix * vec4(world, 1.);
    // Guests shrink away where it empties and at the end of a trip, so nobody blinks out.
    float size = smoothstep(0., .01, along) * (1. - smoothstep(.99, 1., along))
        * smoothstep(gait.z, gait.z + .03, crowding) * aside.z * way.z;
    float wide = 1.;
    vColour = personLight(covered(color, gait.x + gait.z, wide), world);
    gl_Position = size > .01 && isSeen(view.z, gait.x + gait.z) ? projectionMatrix * view : vec4(0., 0., -2., 1.);
    gl_PointSize = personSize(view.z) * size * wide;
}`;

const EVERY_RIDE_COUNTS: ReadonlySet<Place> = new Set(['dl', 'dca', 'island', 'redwood']);

// Made ahead of the guests, because its shader takes longer to ready than any other.
export function createCrowdMaterial(uniforms: Uniforms): ShaderMaterial {
    const {
        moving: time,
        pointSize,
        guestCap,
        ambient,
        sunColour,
        lampMap,
        lateMap,
        night,
        lamps,
    } = uniforms;
    const { vehicles, stretches, ropes, rain } = uniforms;
    return new ShaderMaterial({
        uniforms: {
            ...{ time, pointSize, guestCap, ambient, sunColour, lampMap, lateMap, night, lamps },
            ...{ vehicles, stretches, ropes, rain },
            trips: { value: null },
        },
        vertexShader: CROWD_VERTEX,
        fragmentShader: PERSON_DOT,
    });
}

export function createCrowd(
    material: ShaderMaterial,
    { guests, stops, positions, gaits, colours }: CrowdPlan,
): Crowd {
    const table = new Float32Array(stops.length * STOPS * 4);
    const texture = new DataTexture(table, STOPS, stops.length, RGBAFormat, FloatType);
    Object.assign(material.uniforms, { trips: { value: texture } });
    material.addEventListener('dispose', () => texture.dispose());
    const geometry = new BufferGeometry()
        .setAttribute('position', new BufferAttribute(positions, 3))
        .setAttribute('gait', new BufferAttribute(gaits, 4))
        .setAttribute('color', new BufferAttribute(colours, 3));
    const object = new Points(geometry, material);
    object.frustumCulled = false;
    let crowding = (_stop: Stop): number => 0;
    stops.forEach((trip, row) => {
        for (let i = 0; i < STOPS; i++) {
            const stop = trip[Math.min(i, trip.length - 1)];
            if (stop) table.set([...stop.spot, stop.share], (row * STOPS + i) * 4);
        }
    });

    function fill(): void {
        stops.forEach((trip, row) => {
            let level = 0;
            for (let i = 0; i < STOPS; i++) {
                const stop = trip[i];
                if (stop) level = crowding(stop) + (stop.under ? UNDER : 0);
                table[(row * STOPS + i) * 4 + 3] = level;
            }
        });
        texture.needsUpdate = true;
    }

    fill();
    return {
        object,
        setAmount(amounts, looks = []) {
            const pull = pullOf(looks);
            const pulls = new Map<readonly NearRide[], number>();
            const pullAt = (near: readonly NearRide[]) => {
                const known = pulls.get(near) ?? pull(near);
                pulls.set(near, known);
                return known;
            };
            crowding = ({ place, near }) =>
                Math.min(amounts[place] * (EVERY_RIDE_COUNTS.has(place) ? pullAt(near) : 1), 1);
            fill();
        },
        showing() {
            const counts = { dl: 0, dca: 0, gates: 0, downtown: 0, island: 0, redwood: 0 };
            for (const { trip, start, rank } of guests) {
                const stop = stops[trip]?.findLast(({ share }) => share <= start);
                if (stop && rank < crowding(stop)) counts[stop.place]++;
            }
            return counts;
        },
    };
}
