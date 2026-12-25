type Spot = readonly [x: number, z: number];

// The oval walkway in front of Pirates of the Caribbean, whose northern half is the deck.
export const OVAL = {
    x: -17.05,
    z: -24.95,
    outer: [1.9, 0.98],
    inner: [1.34, 0.46],
    rise: 0.25,
} as const;

// The timber bridge that carries Indiana Jones Adventure's queue into the jungle.
export const QUEUE_BRIDGE = {
    from: [-14, -21.8],
    to: [-11.85, -23.45],
    width: 0.3,
    rise: 0.375,
    ramp: 0.24,
} as const;

const [OUT_X, OUT_Z] = OVAL.outer;
const [IN_X, IN_Z] = OVAL.inner;
const [MID_X, MID_Z] = [(OUT_X + IN_X) / 2, (OUT_Z + IN_Z) / 2];
const GENTLE = 0.42;
const { from: FOOT, to: HEAD } = QUEUE_BRIDGE;
const LENGTH = Math.hypot(HEAD[0] - FOOT[0], HEAD[1] - FOOT[1]);
const AHEAD: Spot = [(HEAD[0] - FOOT[0]) / LENGTH, (HEAD[1] - FOOT[1]) / LENGTH];

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

// How high the oval's deck is, by how far round from its nearer end.
function ovalRise(across: number, north: number): number {
    const [x, z] = [Math.abs(across) / MID_X, north / MID_Z];
    return OVAL.rise * smooth(clamp(z / Math.max(x + z, 1e-6) / GENTLE));
}

export function ovalPoint(angle: number, edge: 'outer' | 'inner'): readonly [Spot, number] {
    const [a, b] = OVAL[edge];
    const [across, north] = [Math.cos(angle) * a, Math.sin(angle) * b];
    return [
        [OVAL.x + across, OVAL.z - north],
        ovalRise(Math.cos(angle) * MID_X, Math.sin(angle) * MID_Z),
    ];
}

// How high guests stand above the ground, which is nowhere but on the two raised ways.
export function raisedAt(x: number, z: number): number {
    const [across, north] = [x - OVAL.x, OVAL.z - z];
    const within = (across / OUT_X) ** 2 + (north / OUT_Z) ** 2 <= 1;
    const court = (across / IN_X) ** 2 + (north / IN_Z) ** 2 < 1;
    if (north > 0 && within && !court) return ovalRise(across, north);
    const [dx, dz] = [x - FOOT[0], z - FOOT[1]];
    const along = (dx * AHEAD[0] + dz * AHEAD[1]) / LENGTH;
    const aside = Math.abs(dx * AHEAD[1] - dz * AHEAD[0]);
    if (aside > QUEUE_BRIDGE.width / 2 || along < 0 || along > 1) return 0;
    return QUEUE_BRIDGE.rise * clamp(Math.min(along, 1 - along) / QUEUE_BRIDGE.ramp);
}

const float = (value: number) => value.toFixed(5);
const pair = ([a, b]: readonly [number, number]) => `vec2(${float(a)}, ${float(b)})`;

// The same heights for the crowd's shader.
export const RAISED_AT = `
float raisedAt(vec2 at) {
    vec2 oval = vec2(at.x - ${float(OVAL.x)}, ${float(OVAL.z)} - at.y);
    vec2 turn = vec2(abs(oval.x), oval.y) / ${pair([MID_X, MID_Z])};
    float round = clamp(turn.y / max(turn.x + turn.y, 1e-6) / ${float(GENTLE)}, 0., 1.);
    float deck = step(1e-6, oval.y) * step(length(oval / ${pair(OVAL.outer)}), 1.)
        * step(1., length(oval / ${pair(OVAL.inner)}));
    vec2 off = at - ${pair(FOOT)}, ahead = ${pair(AHEAD)};
    float along = dot(off, ahead) / ${float(LENGTH)};
    float aside = abs(off.x * ahead.y - off.y * ahead.x);
    float bridge = step(aside, ${float(QUEUE_BRIDGE.width / 2)}) * step(0., along) * step(along, 1.);
    float climb = clamp(min(along, 1. - along) / ${float(QUEUE_BRIDGE.ramp)}, 0., 1.);
    return max(deck * round * round * (3. - 2. * round) * ${float(OVAL.rise)},
        bridge * climb * ${float(QUEUE_BRIDGE.rise)});
}`;

const STEP = 0.05;
const HIGHEST_STEP = 0.07;
const nearEither = (x: number, z: number) => x > -19.5 && x < -11 && z > -26.5 && z < -21;

// Whether a straight walk never jumps on or off the side of a raised way.
export function keepsLevel([x0, z0]: Spot, [x1, z1]: Spot): boolean {
    if (!nearEither(x0, z0) && !nearEither(x1, z1)) return true;
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / STEP));
    let before = raisedAt(x0, z0);
    for (let i = 1; i <= steps; i++) {
        const here = raisedAt(x0 + ((x1 - x0) * i) / steps, z0 + ((z1 - z0) * i) / steps);
        if (Math.abs(here - before) > HIGHEST_STEP) return false;
        before = here;
    }
    return true;
}
