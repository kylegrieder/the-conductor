import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';

export type Face = readonly [Vector3, Vector3, Vector3];
export type FacePaint = (centre: Vector3, up: number, dice: number) => Color;

export function hash(a: number, b = 0): number {
    const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return value - Math.floor(value);
}

// Smooth noise along a line, between nought and one.
export function drift(at: number, seed: number): number {
    const step = Math.floor(at);
    const share = at - step;
    const ease = share * share * (3 - 2 * share);
    return hash(step, seed) * (1 - ease) + hash(step + 1, seed) * ease;
}

// The faces between two rows of points, leaving out those with no area.
export function strip(near: readonly Vector3[], far: readonly Vector3[]): Face[] {
    return near.slice(1).flatMap((b, i): Face[] => {
        const [a, c, d] = [near[i], far[i + 1], far[i]];
        if (!a || !c || !d) return [];
        const faces: Face[] = [
            [a, b, c],
            [a, c, d],
        ];
        return faces.filter(
            ([p, q, r]) =>
                p.distanceTo(q) > 1e-4 && q.distanceTo(r) > 1e-4 && r.distanceTo(p) > 1e-4,
        );
    });
}

export const rows = (lines: readonly (readonly Vector3[])[]): Face[] =>
    lines.slice(1).flatMap((far, i) => strip(lines[i] ?? far, far));

// Flat faces that share nothing, each in one colour.
export function painted(faces: readonly Face[], paint: FacePaint): BufferGeometry {
    const geometry = new BufferGeometry().setFromPoints(faces.flat());
    geometry.computeVertexNormals();
    const normal = geometry.getAttribute('normal');
    const colours = faces.flatMap(([a, b, c], i) => {
        const centre = a.clone().add(b).add(c).divideScalar(3);
        // Two triangles make one facet of rock, so both take the same dice
        const colour = paint(centre, Math.abs(normal.getY(i * 3)), hash(i >> 1, 7));
        const { r, g, b: blue } = colour;
        return [r, g, blue, r, g, blue, r, g, blue];
    });
    return geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

export interface Strata {
    // Colours from the ground up, each with the height where it ends.
    readonly bands: readonly (readonly [top: number, colour: string])[];
    readonly ledge: string;
}

export function strataPaint({ bands, ledge }: Strata): FacePaint {
    const layers = bands.map(([top, colour]) => ({ top, colour: new Color(colour) }));
    const pale = new Color(ledge);
    return ({ x, y, z }, up, dice) => {
        const wavy = y + 0.05 * Math.sin(x * 2.1 + z * 1.7);
        const layer = layers.find(({ top }) => wavy < top) ?? layers.at(-1);
        const colour = up > 0.72 ? pale : (layer?.colour ?? pale);
        return colour.clone().multiplyScalar(0.88 + 0.2 * dice);
    };
}

export const RED_ROCK: Strata = {
    bands: [
        [0.16, '#985c47'],
        [0.34, '#ae7359'],
        [0.5, '#9b5e49'],
        [0.8, '#b68069'],
        [1, '#a46b56'],
        [1.35, '#c0907a'],
        [9, '#cda78e'],
    ],
    ledge: '#cca48a',
};
export const PALE_ROCK: Strata = {
    bands: [
        [0.2, '#a56c55'],
        [0.5, '#bd8a72'],
        [0.7, '#ad765e'],
        [1.1, '#caa189'],
        [1.35, '#ba8c75'],
        [1.75, '#d8b796'],
        [2.05, '#cbb296'],
        [9, '#d9c6a8'],
    ],
    ledge: '#dccbb0',
};
