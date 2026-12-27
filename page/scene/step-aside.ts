import { STREET_VEHICLES } from './street-route';

// Half the length and half the width that guests leave free round each vehicle.
export const ROOMS = STREET_VEHICLES.map(({ length, width }) => ({
    half: length / 2 + 0.03,
    room: width / 2 + 0.035,
}));
// How far ahead of a vehicle people have moved over, and have vanished if they are to change sides.
export const [MOVES_AT, FADES_AT] = [0.2, 0.4] as const;

const clear = (by: string, i: number, from: number, to: number) => `
    away = lengthOf(vehicles[${i}], at, right, across);
    float ${by}${i} = min(1., length(vehicles[${i}].zw)) * (1. - smoothstep(${from.toFixed(3)}, ${to.toFixed(3)}, away));`;

// Moves someone out of the way of a vehicle, to whichever side of it they are on. Whoever would
// have to change sides shrinks to nothing first, and so does anyone with nowhere left to stand.
export const STEP_ASIDE = `
uniform vec4 vehicles[${STREET_VEHICLES.length}];
float lengthOf(vec4 vehicle, vec2 at, out vec2 right, out float across) {
    vec2 ahead = vehicle.zw / max(length(vehicle.zw), .001), from = at - vehicle.xy;
    right = vec2(-ahead.y, ahead.x);
    across = dot(from, right);
    return abs(dot(from, ahead));
}
vec3 stepAside(vec2 at) {
    vec2 right;
    float across, away, size = 1.;
${ROOMS.map(({ half, room }, i) => {
    const wide = room.toFixed(3);
    return `${clear('fading', i, half + MOVES_AT, half + FADES_AT)}
    ${clear('moving', i, half, half + MOVES_AT).trim()}
    size *= 1. - fading${i} * (1. - smoothstep(.02, .3, abs(across) / ${wide}));
    at += right * (across < 0. ? -1. : 1.) * max(${wide} - abs(across), 0.) * moving${i};`;
}).join('')}
${ROOMS.map(
    ({ half, room }, i) => `${clear('inside', i, half - 0.02, half + 0.04)}
    size *= 1. - inside${i} * (1. - smoothstep(.55, .9, abs(across) / ${room.toFixed(3)}));`,
).join('')}
    return vec3(at, size);
}`;
