import { Vector3, Vector4 } from 'three';

import type { Running } from './parade-route';

// The stretches of the parades' ways that are roped off at the moment, as straight pieces.
export const STRETCHES = 52;
// How far from the middle of its way guests keep, just in front of those who stand and watch.
export const KEEPS_OFF = 0.36;
const NOWHERE = [0, 9999, 0, 9998] as const;
const [PIECE, EARLY] = [0.75, 1.2];

// Beside a wall or the water there is nowhere to move to, so guests there leave instead.
export const NARROWS: readonly (readonly [x: number, z: number, radius: number])[] = [
    [14.6, -57.8, 1.6],
    [4.1, -38.1, 1.6],
    [7.05, -45.1, 0.75],
    [0.8, -15.6, 1.4],
    [4.2, 16.1, 1.2],
    [-2.2, 18.5, 0.5],
    [-10.6, 31.9, 0.7],
    [-14.4, 32.6, 0.8],
];

export const noStretches = (): Vector4[] =>
    Array.from({ length: STRETCHES }, () => new Vector4(...NOWHERE));

export interface Rope {
    readonly stretches: Vector4[];
    // How many pieces belong to the first parade, and how far each of two parades' ropes reach.
    readonly ropes: Vector3;
}

export function ropeOff({ stretches, ropes }: Rope, parades: readonly Running[]): void {
    let next = 0;
    ropes.set(0, 0, 0);
    parades.slice(0, 2).forEach(({ programme, head, back, closed }, which) => {
        const { curve, long } = programme;
        const way = curve.getLength();
        const from = Math.min(Math.max(0, head - long - 0.2), way);
        const to = Math.min(way, head + EARLY);
        const count = Math.max(Math.ceil((to - from) / PIECE), 1);
        const at = (i: number) => {
            const share = (from + ((to - from) * i) / count) / way;
            return curve.getPointAt(back ? 1 - share : share);
        };
        for (let i = 0; i < count; i++) {
            const [a, b] = [at(i), at(i + 1)];
            stretches[next++]?.set(a.x, a.z, b.x, b.z);
        }
        if (which === 0) ropes.x = next;
        ropes.setComponent(which + 1, KEEPS_OFF * closed);
    });
    for (const spare of stretches.slice(next)) spare.set(...NOWHERE);
}

// 1 in the middle of a narrow spot and 0 outside it.
const narrow = NARROWS.map(
    ([x, z, r]) =>
        `1. - smoothstep(${(r * 0.8).toFixed(2)}, ${r.toFixed(2)}, distance(at, vec2(${x}, ${z})))`,
).reduce((most, share) => `max(${most}, ${share})`);

// Moves someone back to the edge of the parade's way, or shrinks whoever would have to cross it.
export const MAKE_WAY = `
uniform vec4 stretches[${STRETCHES}];
uniform vec3 ropes;
vec3 makeWay(vec2 at) {
    if (ropes.y <= 0.) return vec3(at, 1.);
    vec2 off = vec2(9.);
    float push = 0., keep = 1.;
    for (int i = 0; i < ${STRETCHES}; i++) {
        vec2 from = stretches[i].xy, along = stretches[i].zw - from;
        vec2 away = at - from - along * clamp(dot(at - from, along) / max(dot(along, along), .0001), 0., 1.);
        float reach = float(i) < ropes.x ? ropes.y : ropes.z;
        if (reach - length(away) > push) { push = reach - length(away); off = away; keep = reach; }
    }
    if (push <= 0.) return vec3(at, 1.);
    float far = length(off), tight = ${narrow};
    float size = smoothstep(.1, .5, far / keep) * (1. - tight * smoothstep(0., .08, push));
    size = mix(1., size, keep / ${KEEPS_OFF.toFixed(2)});
    return vec3(at + off / max(far, .0001) * push, size);
}`;
