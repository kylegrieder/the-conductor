import { Color, Vector2 } from 'three';

import type { Mesa, MesaKind } from '../map/types';
import type { Vec3 } from './astronomy';
import { contains, extent, ring, ringCentre, type Ring } from './outline';
import { between, type Random } from './random';

export interface RockTriangle {
    readonly points: readonly [Vec3, Vec3, Vec3];
    readonly colour: Color;
}

interface Rock {
    readonly bands: readonly [string, string, string];
    readonly top?: string;
    // How far in from the edge the rock keeps climbing.
    readonly climb: number;
    readonly fins: number;
}

const STEP = 0.19;
const LEDGES = 3;
const ROCKS: Readonly<Record<MesaKind | 'granite' | 'badlands' | 'riverbank', Rock>> = {
    range: { bands: ['#c96f3b', '#e29a60', '#a65429'], climb: 0.95, fins: 9 },
    cap: { bands: ['#cf7842', '#e8a76d', '#ad5a2d'], climb: 1.1, fins: 0 },
    thunder: { bands: ['#cf9672', '#dbab86', '#b0714f'], top: '#c9a487', climb: 0.9, fins: 0 },
    bayou: { bands: ['#a06a40', '#8b7a45', '#7a5434'], top: '#56732f', climb: 1.2, fins: 0 },
    castlerock: { bands: ['#c3a58a', '#cfb59c', '#9e968a'], climb: 0.8, fins: 0 },
    riverbank: { bands: ['#c4ae92', '#d0bda3', '#9f8b74'], top: '#7c8a52', climb: 1, fins: 0 },
    lagoon: { bands: ['#8d8272', '#a39579', '#756c61'], top: '#5f7a45', climb: 1.5, fins: 0 },
    granite: { bands: ['#93816c', '#a8967f', '#76675a'], top: '#56703c', climb: 1.8, fins: 0 },
    badlands: { bands: ['#93836d', '#a5947b', '#7c6e5c'], climb: 1.3, fins: 4 },
};

export type Hill = Omit<Mesa, 'kind'> & { readonly kind: keyof typeof ROCKS };

function distanceToEdge(corners: Ring, x: number, z: number): number {
    return corners.reduce((nearest, a, i) => {
        const b = corners.at(i - 1) ?? a;
        const [dx, dz] = [b.x - a.x, b.y - a.y];
        const along = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
        const t = Math.min(1, Math.max(0, along));
        return Math.min(nearest, Math.hypot(a.x + dx * t - x, a.y + dz * t - z));
    }, Infinity);
}

const ease = (t: number) => t * t * (3 - 2 * t);
const wobble = (x: number, z: number) =>
    0.5 * Math.sin(x * 2.1 + z * 1.3) + 0.3 * Math.sin(x * 4.7 - z * 3.9) + 0.2 * Math.sin(z * 8.3);

// The Cadillac Range is shaped like a row of tail fins: a long rise, then a sheer drop.
function finShare(fins: number, from: Vector2, x: number, z: number): number {
    if (fins === 0) return 0.85 + 0.15 * wobble(x, z);
    const turn = (Math.atan2(z - from.y, x - from.x) / (Math.PI * 2) + 1) * fins;
    return 0.4 + 0.6 * (turn - Math.floor(turn)) ** 1.5 + 0.06 * wobble(x, z);
}

function heights({ kind, height }: Hill, corners: Ring) {
    const { climb, fins } = ROCKS[kind];
    const { x0, x1, z0, z1 } = extent(corners);
    // A small rock has no room for the full climb, and would come out as a low mound.
    const reach = Math.min(climb, (Math.min(x1 - x0, z1 - z0) / 2) * 0.4);
    // The range wraps round the town, so its peaks are counted from the middle of the town.
    const from = fins > 0 ? new Vector2((x0 + x1) / 2, z0 + 3.5) : ringCentre(corners);
    return (x: number, z: number): number => {
        if (!contains(corners, x, z)) return 0;
        const inward = Math.min(1, distanceToEdge(corners, x, z) / reach);
        const climbed = Math.min(1, inward * (1 + 0.12 * wobble(x * 1.7, z * 1.7)));
        const ledge = Math.floor(climbed * LEDGES);
        const shelf = (ledge + ease(Math.min(1, (climbed * LEDGES - ledge) * 1.6))) / LEDGES;
        return height * Math.min(1, shelf) * finShare(fins, from, x, z) * 1.25;
    };
}

export function mesaTriangles(mesa: Hill, random: Random): readonly RockTriangle[] {
    const { bands, top } = ROCKS[mesa.kind];
    const corners = ring(mesa.outline);
    const heightAt = heights(mesa, corners);
    const { x0, x1, z0, z1 } = extent(corners);
    const point = (x: number, z: number): Vec3 => [x, heightAt(x, z), z];
    const paint = (points: readonly [Vec3, Vec3, Vec3]): Color => {
        const middle = (points[0][1] + points[1][1] + points[2][1]) / 3;
        const spread =
            Math.max(...points.map(([, y]) => y)) - Math.min(...points.map(([, y]) => y));
        const band = Math.sin(middle * 8);
        const layer = band > 0.35 ? bands[1] : band < -0.5 ? bands[2] : bands[0];
        const flat = spread < STEP * 0.9 && middle > 0.15;
        return new Color(top && flat ? top : layer).multiplyScalar(between(random, 0.97, 1.03));
    };
    const triangles: RockTriangle[] = [];
    const add = (...points: [Vec3, Vec3, Vec3]) => {
        if (points.some(([, y]) => y > 0)) triangles.push({ points, colour: paint(points) });
    };
    const along = (from: number, to: number) =>
        Array.from({ length: Math.ceil((to - from) / STEP) + 3 }, (_, i) => from + (i - 1) * STEP);
    const rows = along(z0, z1);
    const grid = along(x0, x1).map((x) => rows.map((z) => point(x, z)));
    grid.forEach((column, i) => {
        column.forEach((a, j) => {
            const [b, c, d] = [grid[i + 1]?.[j], grid[i + 1]?.[j + 1], column[j + 1]];
            if (!b || !c || !d) return;
            add(a, c, b);
            add(a, d, c);
        });
    });
    return triangles;
}
