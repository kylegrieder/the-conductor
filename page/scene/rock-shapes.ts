import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';

import type { Put } from './pieces';

export interface RockPaint {
    readonly side: string;
    // Ledges and tops, which the sun bleaches.
    readonly ledge: string;
    // Overhangs and cracks.
    readonly shade: string;
    // The colours that run down the sides in stripes, for rock with an upright grain.
    readonly streaks?: readonly string[];
}

interface Layer {
    readonly y: number;
    readonly radius: number;
}

interface Stack {
    readonly sides: number;
    readonly seed: number;
    readonly rough: number;
    readonly paint: RockPaint;
}

export const THUNDER: RockPaint = { side: '#c98a68', ledge: '#ddb48e', shade: '#96573f' };
export const BOULDER: RockPaint = { side: '#a99a86', ledge: '#c2b49e', shade: '#7f7263' };

export const noise = (seed: number, i: number) => {
    const value = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    return value - Math.floor(value);
};

// A pillar of rock through rings of the given sizes, with its ledges pale and its overhangs dark.
export function rockStack(
    layers: readonly Layer[],
    { sides, seed, rough, paint }: Stack,
): BufferGeometry {
    const flutes = Array.from({ length: sides }, (_, i) => 1 - rough * noise(seed, i));
    const rings = layers.map(({ y, radius }, level) =>
        flutes.map((flute, i) => {
            const angle = ((i + 0.3 * Math.sin(seed + level * 0.7)) / sides) * Math.PI * 2;
            const reach = radius * flute * (1 - rough * 0.35 * noise(seed + level, i));
            return new Vector3(Math.sin(angle) * reach, y, Math.cos(angle) * reach);
        }),
    );
    const top = new Vector3(0, layers.at(-1)?.y ?? 0, 0);
    return carved(rings, top, seed, paint);
}

// The faces between rings of points and over the last one, painted by which way they look.
export function carved(
    rings: readonly (readonly Vector3[])[],
    top: Vector3,
    seed: number,
    paint: RockPaint,
): BufferGeometry {
    const faces = rings.flatMap((ring, level) =>
        ring.flatMap((a, i) => {
            const b = ring[(i + 1) % ring.length] ?? a;
            const [c, d] = [rings[level + 1]?.[(i + 1) % ring.length], rings[level + 1]?.[i]];
            return c && d ? [a, b, c, a, c, d] : [a, b, top];
        }),
    );
    return paintRock(faces, rings[0]?.length ?? 1, seed, paint);
}

// Faces of rock, painted by which way they look, with a grain that repeats after so many of them.
export function paintRock(
    faces: readonly Vector3[],
    sides: number,
    seed: number,
    paint: RockPaint,
): BufferGeometry {
    const geometry = new BufferGeometry().setFromPoints([...faces]);
    geometry.computeVertexNormals();
    const [side, ledge, shade] = [paint.side, paint.ledge, paint.shade].map((c) => new Color(c));
    const streaks = paint.streaks?.map((c) => new Color(c)) ?? [];
    const grain = (face: number) =>
        streaks[Math.floor(noise(seed, face % sides) * streaks.length)] ?? side;
    const normal = geometry.getAttribute('normal');
    const colours = Array.from({ length: normal.count }, (_, i) => {
        const up = normal.getY(i);
        const base =
            (up > 0.45 ? ledge : up < -0.12 ? shade : grain(Math.floor(i / 6))) ??
            new Color(paint.side);
        const { r, g, b } = base
            .clone()
            .multiplyScalar(0.94 + 0.1 * noise(seed, Math.floor(i / 6)));
        return [r, g, b];
    });
    geometry.setAttribute('color', new Float32BufferAttribute(colours.flat(), 3));
    return geometry;
}

type Spot = readonly [x: number, z: number];

// A finger of soft rock, worn thin between its harder layers and wearing a cap.
export function addHoodoo(
    put: Put,
    [x, z]: Spot,
    radius: number,
    [from, to]: readonly [from: number, to: number],
    paint = THUNDER,
): void {
    const seed = x * 7.1 + z * 3.3;
    const height = to - from;
    const drums = Math.max(2, Math.min(8, Math.round(height / 0.32)));
    const layers = Array.from({ length: drums }, (_, i) => {
        const [low, share] = [from + (height * i) / drums, i / drums];
        const wide = radius * (1 - 0.6 * share) * (0.84 + 0.32 * noise(seed, i));
        return [
            { y: low, radius: wide * (0.8 + 0.12 * noise(seed, i + 9)) },
            { y: low + (height / drums) * 0.3, radius: wide * 1.05 },
            { y: low + (height / drums) * 0.8, radius: wide * 0.95 },
        ];
    }).flat();
    const cap = [
        { y: to, radius: radius * 0.34 },
        { y: to + radius * 0.12, radius: radius * 0.44 },
        { y: to + radius * 0.3, radius: radius * 0.3 },
    ];
    const stack = rockStack([...layers, ...cap], { sides: 6, seed, rough: 0.3, paint });
    put(stack, 'painted', [x, 0, z]);
}

// A block of rock with a flat top and a few deep cracks.
export function addButte(
    put: Put,
    [x, z]: Spot,
    [wide, deep]: readonly [wide: number, deep: number],
    [from, to]: readonly [from: number, to: number],
    paint = THUNDER,
): void {
    const seed = x * 5.3 + z * 9.7;
    const height = to - from;
    const layers = [
        { y: from, radius: 1.06 },
        { y: from + height * 0.42, radius: 0.94 },
        { y: from + height * 0.5, radius: 1 },
        { y: from + height * 0.88, radius: 0.9 },
        { y: to, radius: 0.72 },
    ];
    const stack = rockStack(layers, { sides: 8, seed, rough: 0.34, paint });
    put(stack.scale(wide / 2, 1, deep / 2), 'painted', [x, 0, z]);
    if (height < 0.4) return;
    // A lower shoulder, so that blocks run together instead of standing like posts
    const angle = noise(seed, 3) * Math.PI * 2;
    const low = layers.map(({ y, radius }) => ({ y: from + (y - from) * 0.62, radius }));
    const shoulder = rockStack(low, { sides: 7, seed: seed + 1, rough: 0.34, paint });
    const at = [x + Math.sin(angle) * wide * 0.3, 0, z + Math.cos(angle) * deep * 0.3] as const;
    put(shoulder.scale(wide * 0.44, 1, deep * 0.44), 'painted', at);
}

// One long mass of rock with a flat top, whose foot follows an outline on the ground.
export function addMass(
    put: Put,
    outline: readonly Spot[],
    top: number,
    paint: RockPaint = THUNDER,
): void {
    const middle = outline.reduce(
        (sum, [x, z]) => sum.add(new Vector3(x / outline.length, 0, z / outline.length)),
        new Vector3(),
    );
    const seed = middle.x * 4.1 + middle.z * 6.7;
    const rings = [
        [0, 1],
        [0.46, 0.97],
        [0.54, 1],
        [0.9, 0.95],
        [1, 0.88],
    ].map(([share = 0, reach = 1], level) =>
        outline.map(([x, z], i) => {
            const worn = reach * (1 - 0.05 * noise(seed + level, i));
            const y = top * share * (level < 4 ? 1 : 1 - 0.08 * noise(seed, i));
            const at = new Vector3(x, 0, z).lerp(middle, 1 - worn);
            return at.setY(y);
        }),
    );
    put(carved(rings, middle.clone().setY(top), seed, paint), 'painted', [0, 0, 0]);
}

const SQUARE = [0.34, 0.66, 1.34, 1.66, 2.34, 2.66, 3.34, 3.66];

// A slab with upright sides and cut corners, for the blocks that stand on such a mass.
export function addBlock(
    put: Put,
    [x, z]: Spot,
    [wide, deep]: readonly [wide: number, deep: number],
    [from, to]: readonly [from: number, to: number],
    paint: RockPaint = THUNDER,
): void {
    const seed = x * 8.3 + z * 2.9;
    const rings = [
        [0, 1.24],
        [0.5, 1.2],
        [0.56, 1.14],
        [1, 1.06],
    ].map(([share = 0, reach = 1], level) =>
        SQUARE.map((corner, i) => {
            const angle = (corner * Math.PI) / 2 + (noise(seed, i) - 0.5) * 0.16;
            const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
            const out = (reach * (1 - 0.08 * noise(seed + level, i))) / 2;
            const square = out / Math.max(Math.abs(sin), Math.abs(cos));
            return new Vector3(
                sin * square * wide,
                from + (to - from) * share,
                cos * square * deep,
            );
        }),
    );
    put(carved(rings, new Vector3(0, to, 0), seed, paint), 'painted', [x, 0, z]);
}

// A rounded boulder, sunk a little into the ground.
export function addBoulder(put: Put, [x, z]: Spot, size: number, paint = BOULDER, base = 0): void {
    const layers = [
        { y: base - 0.03, radius: size },
        { y: base + size * 0.45, radius: size * 0.95 },
        { y: base + size * 0.85, radius: size * 0.5 },
    ];
    const seed = x * 3.7 + z * 11.9;
    put(rockStack(layers, { sides: 6, seed, rough: 0.35, paint }), 'painted', [x, 0, z]);
}

// A dark opening in a rock, facing forward, with a boulder on either side and a slab across them.
export function addCaveMouth(
    put: Put,
    [wide, high]: readonly [wide: number, high: number],
    paint: RockPaint,
): void {
    put(new BoxGeometry(wide, high, 0.1), '#120d0a', [0, high / 2, -0.05]);
    const size = high * 0.42;
    for (const side of [-1, 1]) {
        const jamb = [
            { y: 0, radius: size },
            { y: high * 0.6, radius: size * 0.9 },
            { y: high * 1.15, radius: size * 0.7 },
        ];
        const stone = rockStack(jamb, { sides: 6, seed: wide + side, rough: 0.25, paint });
        put(stone, 'painted', [side * (wide / 2 + size * 0.72), 0, -0.04]);
    }
    const slab = [
        { y: high, radius: 0.9 },
        { y: high * 1.2, radius: 1 },
        { y: high * 1.45, radius: 0.7 },
    ];
    const lintel = rockStack(slab, { sides: 8, seed: high, rough: 0.2, paint });
    put(lintel.scale(wide * 0.95, 1, high * 0.5), 'painted', [0, 0, -0.06]);
}
