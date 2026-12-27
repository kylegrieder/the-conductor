import { STREET_VEHICLES } from './street-route';

const LANES = STREET_VEHICLES.map(({ length, width, name }) => {
    const [half, room] = [length / 2 + 0.03, width / 2 + 0.035];
    // Cars send people to the kerb, because the rails are on their other side.
    const aside = name === 'streetcar' ? 'across < 0. ? -1. : 1.' : '1.';
    return { half: half.toFixed(3), room: room.toFixed(3), aside };
});

// Moves someone out of the way of a vehicle a little before it gets to them.
export const STEP_ASIDE = `
uniform vec4 vehicles[${STREET_VEHICLES.length}];
vec2 stepAside(vec2 at) {
    vec2 from, right;
    float across, near;
${LANES.map(
    ({ half, room, aside }, i) => `
    from = at - vehicles[${i}].xy;
    right = vec2(-vehicles[${i}].w, vehicles[${i}].z);
    across = dot(from, right);
    near = 1. - smoothstep(${half}, ${half} + .3, abs(dot(from, vehicles[${i}].zw)));
    if (near > 0. && abs(across) < ${room}) at += right * ((${aside}) * ${room} - across) * near;`,
).join('')}
    return at;
}`;
