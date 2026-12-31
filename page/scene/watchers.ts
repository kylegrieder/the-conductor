import { BufferGeometry, Color, Float32BufferAttribute, Points, ShaderMaterial } from 'three';

import type { Uniforms } from './materials';
import { CLOTHES, PERSON_COVER, PERSON_DOT, PERSON_LIGHT } from './people';
import { pick, type Random } from './random';

const VERTEX = `
attribute vec2 place;
attribute vec3 color;
varying vec3 vColour;
uniform float time, pointSize, guestCap;
uniform vec2 watched;
${PERSON_LIGHT}
${PERSON_COVER}
void main() {
    float here = smoothstep(watched.x, watched.x + .5, place.x)
        * (1. - smoothstep(watched.y, watched.y + .5, place.x));
    vec3 world = position + vec3(0., .004 * abs(sin(time * 3. + place.y * 40.)), 0.);
    vec4 view = modelViewMatrix * vec4(world, 1.);
    float wide = 1.;
    vColour = personLight(covered(color, place.x + place.y, wide), world);
    gl_Position = here > .01 && isSeen(view.z, place.x + place.y) ? projectionMatrix * view : vec4(0., 0., -2., 1.);
    gl_PointSize = personSize(view.z) * here * wide;
}`;

export interface Watcher {
    readonly x: number;
    readonly z: number;
    // Where this guest stands in the order that they come and go.
    readonly order: number;
}

export interface Watchers {
    readonly object: Points;
    // Only those whose order is between these two are there.
    show(from: number, to: number): void;
}

// Guests who have stopped to watch something.
export function createWatchers(
    guests: readonly Watcher[],
    uniforms: Uniforms,
    random: Random,
): Watchers {
    const colour = new Color();
    const colours = guests.flatMap(() => colour.set(pick(random, CLOTHES)).toArray());
    const places = guests.flatMap(({ order }) => [order, random()]);
    const geometry = new BufferGeometry()
        .setAttribute(
            'position',
            new Float32BufferAttribute(
                guests.flatMap(({ x, z }) => [x, 0.12, z]),
                3,
            ),
        )
        .setAttribute('color', new Float32BufferAttribute(colours, 3))
        .setAttribute('place', new Float32BufferAttribute(places, 2));
    const { time, pointSize, guestCap, ambient, sunColour, lampMap, lateMap, night, lamps, rain } =
        uniforms;
    const watched = { value: [0, 0] };
    const object = new Points(
        geometry,
        new ShaderMaterial({
            uniforms: {
                time,
                pointSize,
                guestCap,
                ambient,
                sunColour,
                lampMap,
                lateMap,
                rain,
                night,
                lamps,
                watched,
            },
            vertexShader: VERTEX,
            fragmentShader: PERSON_DOT,
        }),
    );
    object.name = 'watchers';
    object.frustumCulled = false;
    return {
        object,
        show(from, to) {
            watched.value = [from, to];
        },
    };
}
