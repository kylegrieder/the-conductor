import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';

import { createRandom } from './random';

const HEIGHT = 5.65;
const HALF_WIDTH = 2.85;
const HALF_DEPTH = 3.65;
// The rock stops short on the north side, where the queue and its awnings are.
const NORTH_DEPTH = 3.35;
const AROUND = 84;
const LEVELS = 38;

// How wide the mountain is at each height: a craggy plinth, a ledge, then a slim horn.
const OUTLINE = [
    [0, 1],
    [0.14, 0.95],
    [0.3, 0.86],
    [0.38, 0.78],
    [0.42, 0.58],
    [0.52, 0.45],
    [0.6, 0.38],
    [0.75, 0.26],
    [0.9, 0.16],
    [0.97, 0.1],
    [1, 0.02],
] as const;

// Angles run from east towards south, as they do on the map.
const CAVES = [
    { angle: -0.34, half: 0.075, from: 0.38, to: 0.54 },
    { angle: 0, half: 0.085, from: 0.39, to: 0.58 },
    { angle: 0.32, half: 0.075, from: 0.37, to: 0.52 },
    { angle: 0.12, half: 0.08, from: 0.16, to: 0.27 },
    { angle: 1.25, half: 0.09, from: 0.24, to: 0.38 },
    { angle: 1.85, half: 0.1, from: 0.18, to: 0.32 },
    { angle: -2.6, half: 0.09, from: 0.25, to: 0.38 },
] as const;

const [ROCK, SHADOW, SUNLIT, SNOW, SHADED_SNOW, CAVE] = [
    '#857b73',
    '#625a56',
    '#a2968a',
    '#f4f6f8',
    '#dde3ea',
    '#24211f',
].map((colour) => new Color(colour)) as [Color, Color, Color, Color, Color, Color];

function shareAt(height: number): number {
    const above = OUTLINE.findIndex(([level]) => level >= height);
    const [from, to] = [OUTLINE[Math.max(above - 1, 0)], OUTLINE[Math.max(above, 0)]];
    if (!from || !to || from === to) return from?.[1] ?? 0;
    return from[1] + ((to[1] - from[1]) * (height - from[0])) / (to[0] - from[0]);
}

const crags = (angle: number, height: number) =>
    0.45 * Math.abs(Math.sin(angle * 3.5 + height * 3)) +
    0.3 * Math.sin(angle * 9 - height * 11) +
    0.25 * Math.sin(angle * 17 + height * 23);

const inCave = (angle: number, height: number) =>
    CAVES.some(({ angle: middle, half, from, to }) => {
        const across = Math.abs(Math.atan2(Math.sin(angle - middle), Math.cos(angle - middle)));
        const arch = half * Math.sqrt(Math.max(0, 1 - ((height - from) / (to - from)) ** 4));
        return height > from && height < to && across < arch;
    });

function pointAt(angle: number, height: number): Vector3 {
    const ledge = 0.13 * (((height * 11 + 0.4 * Math.sin(angle * 4)) % 1) - 0.5);
    const rough = 1 + (0.24 * crags(angle, height) - 0.05) * (1 - height * 0.2) - ledge;
    const reach = shareAt(height) * rough * (inCave(angle, height) ? 0.8 : 1);
    // From the south the ridge climbs from the east, and the summit hooks to the west.
    const lean = -0.32 * height - 0.22 * Math.max(0, height - 0.86) * 7;
    return new Vector3(
        Math.cos(angle) * reach * HALF_WIDTH + lean,
        height * HEIGHT,
        Math.sin(angle) * reach * (Math.sin(angle) < 0 ? NORTH_DEPTH : HALF_DEPTH),
    );
}

export function matterhornGeometry(): BufferGeometry {
    const random = createRandom(45);
    const rows = Array.from({ length: LEVELS + 1 }, (_, level) =>
        Array.from({ length: AROUND }, (__, i) => {
            const jitter = (random() - 0.5) * 0.5;
            const angle = ((i + jitter) / AROUND) * Math.PI * 2;
            const edge = level === 0 || level === LEVELS;
            return { angle, height: (level + (edge ? 0 : (random() - 0.5) * 0.6)) / LEVELS };
        }),
    );
    const positions: number[] = [];
    const colours: number[] = [];
    type Spot = { readonly angle: number; readonly height: number };
    const add = (spots: readonly [Spot, Spot, Spot]) => {
        const [a, b, c] = spots.map(({ angle, height }) => pointAt(angle, height)) as [
            Vector3,
            Vector3,
            Vector3,
        ];
        const up = b.clone().sub(a).cross(c.clone().sub(a)).normalize().y;
        const height = (spots[0].height + spots[1].height + spots[2].height) / 3;
        const { angle } = spots[0];
        positions.push(...a.toArray(), ...b.toArray(), ...c.toArray());
        const colour = paint(angle, height, up, random());
        for (let i = 0; i < 3; i++) colours.push(colour.r, colour.g, colour.b);
    };
    rows.slice(1).forEach((upper, level) => {
        const lower = rows[level] ?? [];
        upper.forEach((d, i) => {
            const [a, b, c] = [lower[i], lower[(i + 1) % AROUND], upper[(i + 1) % AROUND]];
            if (!a || !b || !c) return;
            add([a, d, b]);
            add([b, d, c]);
        });
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    return geometry;
}

// Snow lies on the ledges, thickly at the summit and not at all on the plinth.
function paint(angle: number, height: number, up: number, chance: number): Color {
    if (inCave(angle, height)) return CAVE;
    const drift = 0.5 + 0.3 * Math.sin(angle * 5 + height * 14) + 0.2 * Math.sin(angle * 13);
    const cover = Math.max(0, (height - 0.3) / 0.7) * 0.9 + (up - 0.3) * 0.75;
    if (height > 0.3 && chance < 0.9 && cover > 0.2 + drift * 0.45 + chance * 0.2) {
        return chance < 0.4 ? SHADED_SNOW : SNOW;
    }
    if (chance > 0.66) return SUNLIT;
    return chance < 0.28 ? SHADOW : ROCK;
}
