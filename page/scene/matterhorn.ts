import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';

import { craggy, split, type Piece } from './matterhorn-crags';
import { peakPatches, SHOULDER } from './matterhorn-peak';
import { FOOT, GRID, rockAt, spotsNear } from './matterhorn-rock';
import { drawnAt } from './matterhorn-track';
import { noise } from './rock-shapes';

// The falls: from where to where, and half their width.
export const FALLS = [
    { from: [11.78, -42.3], to: [12.62, -41.92], half: 0.034 },
    { from: [9.1, -41.75], to: [8.5, -41.25], half: 0.028 },
] as const;

// Whether the falls have stained the rock here.
const isWet = ({ x, z }: Vector3): boolean =>
    FALLS.some(({ from: [fx, fz], to: [tx, tz], half }) => {
        const [dx, dz] = [tx - fx, tz - fz];
        const share = Math.min(
            1,
            Math.max(0, ((x - fx) * dx + (z - fz) * dz) / (dx * dx + dz * dz)),
        );
        return Math.hypot(x - fx - dx * share, z - fz - dz * share) < half * 5.6;
    });

// A cave in the face of the mountain: where it is, how high its foot, and how wide and tall.
interface Cave {
    readonly at: readonly [x: number, z: number];
    readonly foot: number;
    readonly wide: number;
    readonly tall: number;
    // The way that it looks out, from east towards south.
    readonly looks: number;
}
export const CAVES: readonly Cave[] = [
    // The pair beside each other over the lagoon, and the ledge below them
    { at: [12, -42.9], foot: drawnAt(12.4), wide: 0.28, tall: 0.53, looks: 0.35 },
    { at: [12, -43.3], foot: drawnAt(13.6), wide: 0.18, tall: 0.43, looks: 0.25 },
    { at: [12.4, -44.6], foot: drawnAt(10.8), wide: 0.34, tall: 0.36, looks: -0.1 },
    // Three on the south-west, towards Alice
    { at: [9.3, -42.2], foot: drawnAt(10), wide: 0.3, tall: 0.52, looks: 2.75 },
    { at: [9.5, -41.8], foot: drawnAt(10.8), wide: 0.21, tall: 0.53, looks: 2.55 },
    { at: [9.9, -41.5], foot: drawnAt(9.2), wide: 0.28, tall: 0.47, looks: 2.1 },
];

const [ROCK, SHADOW, SUNLIT, WET, WETTEST, SNOW, SHADED_SNOW, DARK] = [
    '#a3978a',
    '#7d7168',
    '#c0b3a3',
    '#8a6a4a',
    '#6a4c34',
    '#f6f6f4',
    '#dfe3e6',
    '#15110f',
].map((colour) => new Color(colour)) as [Color, Color, Color, Color, Color, Color, Color, Color];

function corners(): readonly (readonly Vector3[])[] {
    const { step, west, north, columns, rows } = GRID;
    return Array.from({ length: rows + 2 }, (_, row) =>
        Array.from({ length: columns + 2 }, (__, column) => {
            const shift = (k: number) => (noise(column * 3.1 + k, row * 1.3) - 0.5) * step * 0.55;
            const x = west + (column - 1) * step + shift(0);
            const z = north + (row - 1) * step + shift(7);
            return new Vector3(x, Math.min(rockAt(x, z), SHOULDER + 0.3), z);
        }),
    );
}

export const outward = ({ looks }: Cave) => new Vector3(Math.cos(looks), 0, Math.sin(looks));

// The place where a cave breaks through the face, a little above its foot.
export function mouthOf(cave: Cave): Vector3 {
    const out = outward(cave);
    const from = new Vector3(cave.at[0], cave.foot, cave.at[1]).addScaledVector(out, 1);
    for (let i = 0; i < 80; i++) {
        if (rockAt(from.x, from.z) > cave.foot + cave.tall * 0.3) break;
        from.addScaledVector(out, -0.03);
    }
    return from;
}

interface Hole {
    // Whether a place lies in the hole, and whether the hole comes within some distance of it.
    readonly holds: (at: Vector3) => boolean;
    readonly near: (at: Vector3, reach: number) => boolean;
    // Whether everything within some distance of a place lies in the hole.
    readonly swallows?: (at: Vector3, reach: number) => boolean;
}
function caveHole(cave: Cave): Hole {
    const [mouth, out] = [mouthOf(cave), outward(cave)];
    const middle = mouth.clone().setY(cave.foot + cave.tall / 2);
    return {
        near: (at, reach) => at.distanceTo(middle) < reach + 0.4 + cave.tall / 2,
        holds: (at) => {
            const [dx, dz] = [at.x - mouth.x, at.z - mouth.z];
            const deep = dx * out.x + dz * out.z;
            if (deep < -0.4 || deep > 0.4) return false;
            const up = (at.y - cave.foot) / cave.tall;
            if (up < 0 || up > 1) return false;
            const arch = up < 0.35 ? (0.35 - up) / 0.35 : (up - 0.35) / 0.65;
            const across = Math.abs(dz * out.x - dx * out.z);
            const ragged = 1 + 0.22 * Math.sin(at.y * 17 + cave.at[1] * 40);
            return across < (cave.wide / 2) * ragged * Math.sqrt(1 - arch ** 2);
        },
    };
}

const [TUNNEL, NEAR_TUNNEL] = [0.118, 0.32];
// The tunnels that may run through a patch of rock round a place.
function tunnelHoles({ x, z }: Vector3): readonly Hole[] {
    return spotsNear(x, z, NEAR_TUNNEL)
        .flat()
        .filter(({ spot }) => spot.bored)
        .map(({ spot: { at } }) => {
            const middle = at.clone().setY(at.y + 0.068);
            const within = (place: Vector3, reach: number) =>
                reach > 0 && place.distanceToSquared(middle) < reach * reach;
            return {
                near: (place: Vector3, reach: number) => within(place, TUNNEL + reach),
                holds: (place: Vector3) => within(place, TUNNEL),
                swallows: (place: Vector3, reach: number) => within(place, TUNNEL - reach),
            };
        });
}

type Patch = readonly Vector3[];

const middleOf = (patch: Patch): Vector3 => {
    const sum = new Vector3();
    for (const at of patch) sum.add(at);
    return sum.divideScalar(patch.length);
};

// Splits a face that a hole may run through, and keeps the parts of it that are solid.
function pierce(face: Piece, holes: readonly Hole[]): readonly Piece[] {
    const [a, b, c] = face;
    const middle = middleOf(face);
    const reach = Math.sqrt(
        Math.max(
            a.distanceToSquared(middle),
            b.distanceToSquared(middle),
            c.distanceToSquared(middle),
        ),
    );
    const close = holes.filter((hole) => hole.near(middle, reach));
    if (close.length === 0) return [face];
    if (close.some(({ swallows }) => swallows?.(middle, reach))) return [];
    const sides = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)];
    const longest = Math.max(...sides);
    if (longest < 0.055) return close.some((hole) => hole.holds(middle)) ? [] : [face];
    const at = sides.indexOf(longest);
    const [from, to, tip] = [face[at] ?? a, face[(at + 1) % 3] ?? b, face[(at + 2) % 3] ?? c];
    const half = from.clone().lerp(to, 0.5);
    const children: readonly Piece[] = [
        [from, half, tip],
        [half, to, tip],
    ];
    const parts = children.map((child) => pierce(child, close));
    // Nothing cut away means that it can stay in one piece
    return parts.every((part, i) => part.length === 1 && part[0] === children[i])
        ? [face]
        : parts.flat();
}

// The two halves of a patch, creased along the slope so that ridges and gullies stay sharp.
function halves([a, b, c, d]: Patch): readonly Piece[] {
    if (!a || !b || !c) return [];
    if (!d) return [[a, b, c]];
    return Math.abs(a.y - c.y) < Math.abs(b.y - d.y)
        ? [
              [a, b, c],
              [a, c, d],
          ]
        : [
              [a, b, d],
              [b, c, d],
          ];
}

// A face of the mountain, and what is left of it beside a hole.
interface Facet {
    readonly face: Piece;
    readonly pieces: readonly Piece[];
}

// The foot of the mountain, with its caves and the ways in and out of its tunnels.
function footFacets(): readonly Facet[] {
    const rows = corners();
    const caves = CAVES.map(caveHole);
    const mouths = CAVES.map((cave) => mouthOf(cave).setY(cave.foot + cave.tall / 2));
    const moved = new Map<string, Vector3>();
    const move = (at: Vector3): Vector3 => {
        const key = `${at.x.toFixed(4)},${at.y.toFixed(4)},${at.z.toFixed(4)}`;
        const known = moved.get(key) ?? craggy(at, SHOULDER, mouths);
        moved.set(key, known);
        return known;
    };
    return rows.slice(1).flatMap((lower, row) =>
        lower.slice(1).flatMap((c, column) => {
            const [a, b, d] = [rows[row]?.[column], rows[row]?.[column + 1], lower[column]];
            if (!a || !b || !d || Math.max(a.y, b.y, c.y, d.y) < 0) return [];
            if (Math.min(a.y, b.y, c.y, d.y) >= SHOULDER) return [];
            const patch = [a, d, c, b];
            const holes = [...caves, ...tunnelHoles(middleOf(patch))];
            return halves(patch)
                .flatMap(split)
                .map(([p, q, r]) => [move(p), move(q), move(r)] as const)
                .map((face) => ({ face, pieces: pierce(face, holes) }));
        }),
    );
}

const slopeOf = (patch: Patch): number => {
    const [a, b, c] = patch;
    return a && b && c ? b.clone().sub(a).cross(c.clone().sub(a)).normalize().y : 0;
};

// Noise that changes smoothly from place to place.
function drifts(x: number, y: number): number {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const ease = (share: number) => share * share * (3 - 2 * share);
    const [right, up] = [ease(x - i), ease(y - j)];
    const row = (at: number) =>
        noise(i * 1.7, at * 3.1) * (1 - right) + noise((i + 1) * 1.7, at * 3.1) * right;
    return row(j) * (1 - up) + row(j + 1) * up;
}

const TOP = drawnAt(44.6);
// Snow lies in streaks along the ledges, from a third of the way up, and nearly covers the summit.
function paint(patch: Patch, chance: number): Color {
    const middle = middleOf(patch);
    const up = slopeOf(patch);
    const height = middle.y / TOP;
    if (height < 0.62 && isWet(middle)) return chance < 0.5 ? WET : WETTEST;
    const around = Math.atan2(middle.z + 43.5, middle.x - 10.6);
    // Streaks a few metres long and hardly a metre high
    const drift = drifts(around * 4.5 + middle.y * 0.8, middle.y * 11 + Math.sin(around * 5) * 1.4);
    const cover = (height - 0.62) * 1.7 + (drift - 0.42) * 2.8 + (up - 0.28);
    if (height > 0.32 && cover > 0) return chance < 0.25 ? SHADED_SNOW : SNOW;
    const grain = Math.sin(middle.y * 9 + Math.sin(around * 4) * 2) * 0.35;
    const tone = grain + (chance - 0.5) * 0.6 + (up - 0.2) * 0.8;
    if (tone > 0.34) return SUNLIT;
    return tone < -0.3 ? SHADOW : ROCK;
}

function painted(faces: readonly { face: readonly Vector3[]; colour: Color }[]): BufferGeometry {
    const geometry = new BufferGeometry().setFromPoints(faces.flatMap(({ face }) => [...face]));
    const colours = faces.flatMap(({ colour: { r, g, b } }) => [r, g, b, r, g, b, r, g, b]);
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    geometry.computeVertexNormals();
    return geometry;
}

function shapeRock(): BufferGeometry {
    const peak = peakPatches().map((patch) => ({ face: patch, pieces: halves(patch) }));
    return painted(
        [...footFacets(), ...peak].flatMap(({ face: whole, pieces }, i) => {
            const colour = paint(whole, noise(i, 5));
            return pieces.map((face) => ({ face, colour }));
        }),
    ).translate(-FOOT[0], 0, -FOOT[1]);
}

let rock: BufferGeometry | undefined;
export function matterhornGeometry(): BufferGeometry {
    rock ??= shapeRock();
    return rock.clone();
}

// Rings of points from the mouth of a hole inwards, whose walls are only seen from inside.
export function lining(rings: readonly (readonly Vector3[])[]): BufferGeometry {
    const faces: { face: Vector3[]; colour: Color }[] = [];
    const add = (...face: Vector3[]) => faces.push({ face, colour: DARK });
    rings.slice(1).forEach((ring, i) => {
        const last = rings[i] ?? [];
        ring.forEach((c, k) => {
            const next = (k + 1) % ring.length;
            const [a, b, d] = [last[k], last[next], ring[next]];
            if (!a || !b || !d) return;
            add(a, c, b);
            add(b, c, d);
        });
    });
    const end = rings.at(-1) ?? [];
    end.slice(2).forEach((c, i) => {
        const [a, b] = [end[0], end[i + 1]];
        if (a && b) add(a, c, b);
    });
    return painted(faces);
}
