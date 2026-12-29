import { BufferGeometry, Color, Float32BufferAttribute, Points, ShaderMaterial } from 'three';

import type { Uniforms } from '../scene/materials';
import { segments } from '../scene/outline';
import { CLOTHES, PERSON_COVER, PERSON_DOT, PERSON_LIGHT } from '../scene/people';
import { between, createRandom, pick } from '../scene/random';
import { isWalked, type OldPark } from './old-park';
import { onPlot } from './plots';

// Nobody counted them minute by minute, so this is only a likely number for a holiday Saturday.
export const MOST_GUESTS = 2600;

const VERTEX = `
attribute vec4 way;
attribute vec3 gait;
attribute vec3 color;
varying vec3 vColour;
uniform float time, pointSize, guestCap;
${PERSON_LIGHT}
${PERSON_COVER}
void main() {
    // There and back along one stretch, with a pause at either end.
    float turn = abs(fract(time * gait.y + gait.x) * 2. - 1.);
    vec2 at = mix(way.xy, way.zw, smoothstep(.04, .96, turn));
    vec3 world = vec3(at.x, .12 + .006 * abs(sin(time * 5. + gait.x * 60.)) * step(.0001, gait.y), at.y);
    vec4 view = modelViewMatrix * vec4(world, 1.);
    float wide = 1.;
    vColour = personLight(covered(color, gait.z, wide), world);
    gl_Position = isSeen(view.z, gait.x + gait.z) ? projectionMatrix * view : vec4(0., 0., -2., 1.);
    gl_PointSize = personSize(view.z) * wide;
}`;

interface Stretch {
    readonly from: readonly [number, number];
    readonly to: readonly [number, number];
    readonly width: number;
    readonly long: number;
}

// Main Street belongs to its own pavements, which the map only has as one line.
const EXTRA: readonly Stretch[] = [
    { from: [-0.16, -16.4], to: [-0.16, -29.6], width: 0.16, long: 26 },
    { from: [0.88, -16.4], to: [0.88, -29.6], width: 0.14, long: 26 },
    { from: [-2.6, -15], to: [3.4, -15], width: 1, long: 9 },
    { from: [-5, -3.45], to: [5.6, -3.45], width: 0.5, long: 9 },
    // Up to the turnstiles between the booths, and on to the tunnels.
    { from: [-2.8, -4], to: [-2.7, -7.2], width: 0.5, long: 4 },
    { from: [3.6, -4], to: [3.5, -7.2], width: 0.5, long: 4 },
    { from: [-2.6, -47.6], to: [2.4, -47], width: 1.6, long: 12 },
    { from: [9.6, -33.3], to: [16.2, -34.4], width: 1.4, long: 14 },
    { from: [19.4, -34.6], to: [21.8, -35], width: 1.2, long: 8 },
    // Round the Flight Circle's fence, to watch.
    { from: [16.5, -33.5], to: [19.4, -33.5], width: 0.5, long: 8 },
    { from: [16.4, -36.5], to: [19.4, -36.5], width: 0.5, long: 7 },
];

type Place = readonly [x: number, z: number];

const crosses = ([x, z]: Place, [tx, tz]: Place) => {
    const steps = Math.max(4, Math.ceil(Math.hypot(tx - x, tz - z) / 0.2));
    return Array.from({ length: steps + 1 }, (_, i) => i / steps).some((share) =>
        onPlot(x + (tx - x) * share, z + (tz - z) * share),
    );
};

export function createGuests(park: OldPark, uniforms: Uniforms) {
    const random = createRandom(97);
    const mapped = park.ways
        .filter(({ kind }) => isWalked(kind))
        .flatMap(({ line, width }) =>
            segments(line).map(([a, b]): Stretch => ({
                from: [a.x, a.y],
                to: [b.x, b.y],
                width: width * 0.8,
                long: a.distanceTo(b),
            })),
        )
        .filter(({ long }) => long > 0.25);
    const stretches = [...mapped, ...EXTRA];
    const whole = stretches.reduce((sum, { long }) => sum + long, 0);
    const [way, gait, colour]: [number[], number[], number[]] = [[], [], []];
    // Some walks lead into a building, so there are more tries than guests.
    for (let i = 0; i < MOST_GUESTS * 2 && gait.length < MOST_GUESTS * 3; i++) {
        let left = random() * whole;
        const found = stretches.find(({ long }) => (left -= long) <= 0) ?? stretches[0];
        if (!found) break;
        const [side, slant] = [between(random, -0.5, 0.5), between(random, -0.5, 0.5)];
        const [dx, dz] = [found.to[0] - found.from[0], found.to[1] - found.from[1]];
        const long = Math.hypot(dx, dz);
        const place = (share: number, off: number): Place => [
            found.from[0] + dx * share + (dz / long) * off * found.width,
            found.from[1] + dz * share - (dx / long) * off * found.width,
        ];
        const start = random();
        const end = Math.min(1, Math.max(0, start + between(random, -2.6, 2.6) / long));
        const reach = Math.abs(end - start) * long;
        const stands = random() < 0.35 || reach < 0.3;
        const [here, there] = [place(start, side), place(end, slant)];
        if (crosses(here, there)) continue;
        way.push(...here, ...there);
        gait.push(random(), stands ? 0 : 0.06 / reach, random());
        colour.push(...new Color(pick(random, CLOTHES)).toArray());
    }
    const geometry = new BufferGeometry();
    // Three.js wants a place for every point, though the shader works out its own.
    geometry.setAttribute('position', new Float32BufferAttribute(new Float32Array(gait.length), 3));
    geometry.setAttribute('way', new Float32BufferAttribute(way, 4));
    geometry.setAttribute('gait', new Float32BufferAttribute(gait, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colour, 3));
    const material = new ShaderMaterial({
        uniforms: { ...uniforms },
        vertexShader: VERTEX,
        fragmentShader: PERSON_DOT,
    });
    const object = new Points(geometry, material);
    object.frustumCulled = false;
    object.name = 'guests';
    return {
        object,
        setShare: (share: number) =>
            geometry.setDrawRange(0, Math.round((gait.length / 3) * share)),
    };
}
