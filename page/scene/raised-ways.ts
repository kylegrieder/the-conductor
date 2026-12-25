import type { Flat } from '../map/types';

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

const northOfOval = (z: number) => OVAL.z - z;

function onOval(x: number, z: number): boolean {
    const [across, north] = [x - OVAL.x, northOfOval(z)];
    const within = (across / OUT_X) ** 2 + (north / OUT_Z) ** 2 <= 1;
    return north > 0 && within && (across / IN_X) ** 2 + (north / IN_Z) ** 2 >= 1;
}

const alongBridge = (x: number, z: number) =>
    ((x - FOOT[0]) * AHEAD[0] + (z - FOOT[1]) * AHEAD[1]) / LENGTH;

export function onQueueBridge(x: number, z: number): boolean {
    const along = alongBridge(x, z);
    const aside = Math.abs((x - FOOT[0]) * AHEAD[1] - (z - FOOT[1]) * AHEAD[0]);
    return aside <= QUEUE_BRIDGE.width / 2 && along >= 0 && along <= 1;
}

// How high guests stand above the ground, which is nowhere but on the two raised ways.
export function raisedAt(x: number, z: number): number {
    if (onOval(x, z)) return ovalRise(x - OVAL.x, northOfOval(z));
    if (!onQueueBridge(x, z)) return 0;
    const along = alongBridge(x, z);
    return QUEUE_BRIDGE.rise * clamp(Math.min(along, 1 - along) / QUEUE_BRIDGE.ramp);
}

// The walk round the oval's deck, in stretches short enough to follow its curve.
export const OVAL_WALK: readonly (readonly [Spot, Spot])[] = Array.from({ length: 10 }, (_, i) => {
    const at = (step: number): Spot => {
        const angle = 0.12 + (step / 10) * (Math.PI - 0.24);
        return [OVAL.x + Math.cos(angle) * MID_X, OVAL.z - Math.sin(angle) * MID_Z];
    };
    return [at(i), at(i + 1)];
});

// What the two raised ways cover, where nobody can stand on the ground.
export function raisedFootprints(): readonly Flat[] {
    const arc = (edge: 'outer' | 'inner') =>
        Array.from({ length: 13 }, (_, i) => ovalPoint((i / 12) * Math.PI, edge)[0]);
    const half = QUEUE_BRIDGE.width / 2;
    const corner = ([x, z]: Spot, side: number): Spot => [
        x - AHEAD[1] * half * side,
        z + AHEAD[0] * half * side,
    ];
    return [
        [...arc('outer'), ...arc('inner').toReversed()].flat(),
        [corner(FOOT, 1), corner(HEAD, 1), corner(HEAD, -1), corner(FOOT, -1)].flat(),
    ];
}

const float = (value: number) => value.toFixed(5);

// The same heights for the crowd's shader, in plain sums that a test can also work out.
export const RAISED_AT = `
float raisedAt(vec2 at) {
    float across = at.x - ${float(OVAL.x)};
    float north = ${float(OVAL.z)} - at.y;
    float outer = across * across / ${float(OUT_X ** 2)} + north * north / ${float(OUT_Z ** 2)};
    float inner = across * across / ${float(IN_X ** 2)} + north * north / ${float(IN_Z ** 2)};
    float deck = step(.000001, north) * step(outer, 1.) * step(1., inner);
    float east = abs(across) / ${float(MID_X)};
    float up = north / ${float(MID_Z)};
    float turn = clamp(up / max(east + up, .000001) / ${float(GENTLE)}, 0., 1.);
    float x = at.x - ${float(FOOT[0])};
    float z = at.y - ${float(FOOT[1])};
    float along = (x * ${float(AHEAD[0])} + z * ${float(AHEAD[1])}) / ${float(LENGTH)};
    float aside = abs(x * ${float(AHEAD[1])} - z * ${float(AHEAD[0])});
    float bridge = step(aside, ${float(QUEUE_BRIDGE.width / 2)}) * step(0., along) * step(along, 1.);
    float climb = clamp(min(along, 1. - along) / ${float(QUEUE_BRIDGE.ramp)}, 0., 1.);
    return deck * turn * turn * (3. - 2. * turn) * ${float(OVAL.rise)}
        + bridge * climb * ${float(QUEUE_BRIDGE.rise)};
}`;

const STEP = 0.03;
const nearEither = (x: number, z: number) => x > -19.5 && x < -11 && z > -26.5 && z < -21;

// Whether a step goes on or off a raised way through its rail instead of at one of its ends.
function throughRail(before: Spot, after: Spot): boolean {
    const outsideOval = [before, after].find((spot) => !onOval(...spot));
    if (outsideOval && (onOval(...before) || onOval(...after))) {
        return northOfOval(outsideOval[1]) > 0;
    }
    const outside = [before, after].find((spot) => !onQueueBridge(...spot));
    if (!outside || !(onQueueBridge(...before) || onQueueBridge(...after))) return false;
    const along = alongBridge(...outside);
    return along >= 0 && along <= 1;
}

// Whether a straight walk joins and leaves the raised ways only at their ends.
export function keepsToEnds([x0, z0]: Spot, [x1, z1]: Spot): boolean {
    if (!nearEither(x0, z0) && !nearEither(x1, z1)) return true;
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / STEP));
    let before: Spot = [x0, z0];
    for (let i = 1; i <= steps; i++) {
        const here: Spot = [x0 + ((x1 - x0) * i) / steps, z0 + ((z1 - z0) * i) / steps];
        if (throughRail(before, here)) return false;
        before = here;
    }
    return true;
}
