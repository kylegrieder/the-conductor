import { Vector4 } from 'three';

import type { Running } from './parade-route';

// The stretches of the parades' ways that are roped off at the moment, as straight pieces.
export const STRETCHES = 40;
// How far from the middle of its way guests keep, just in front of those who stand and watch.
export const KEEPS_OFF = 0.36;
const NOWHERE = [0, 9999, 0, 9998] as const;
const [PIECE, EARLY] = [1.1, 1.2];

export const noStretches = (): Vector4[] =>
    Array.from({ length: STRETCHES }, () => new Vector4(...NOWHERE));

export function ropeOff(stretches: readonly Vector4[], parades: readonly Running[]): void {
    let next = 0;
    for (const { programme, head, back } of parades) {
        const { curve, long } = programme;
        const way = curve.getLength();
        const from = Math.max(0, head - long - 0.2);
        const to = Math.min(way, head + EARLY);
        const count = Math.ceil((to - from) / PIECE);
        const at = (i: number) => {
            const share = (from + ((to - from) * i) / count) / way;
            return curve.getPointAt(back ? 1 - share : share);
        };
        for (let i = 0; i < count; i++) {
            const [a, b] = [at(i), at(i + 1)];
            stretches[next++]?.set(a.x, a.z, b.x, b.z);
        }
    }
    for (const spare of stretches.slice(next)) spare.set(...NOWHERE);
}

// Moves someone back to the edge of the parade's way. Whoever would have to cross it shrinks away.
export const MAKE_WAY = `
uniform vec4 stretches[${STRETCHES}];
vec3 makeWay(vec2 at) {
    if (stretches[0].y > 9000.) return vec3(at, 1.);
    vec2 off = vec2(9.);
    for (int i = 0; i < ${STRETCHES}; i++) {
        vec2 from = stretches[i].xy, along = stretches[i].zw - from;
        vec2 away = at - from - along * clamp(dot(at - from, along) / max(dot(along, along), .0001), 0., 1.);
        if (dot(away, away) < dot(off, off)) off = away;
    }
    float far = length(off);
    float size = smoothstep(.1, .5, far / ${KEEPS_OFF.toFixed(2)});
    return vec3(at + off / max(far, .0001) * max(${KEEPS_OFF.toFixed(2)} - far, 0.), size);
}`;
