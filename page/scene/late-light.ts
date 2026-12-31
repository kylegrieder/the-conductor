import { DataTexture, LinearFilter, RedFormat, type Texture } from 'three';

import type { Flat, ResortMap } from '../map/types';
import { LAMPED } from './materials';
import { extent, grown, points, segments } from './outline';
import { LANE } from './streets';

// From 0, where lamps go down with the parks, to 1, where they stay on.
export interface LateLight {
    at(x: number, z: number): number;
    texture(): Texture;
}
type Line = readonly [line: Flat, width: number];
interface Layer {
    readonly areas?: readonly Flat[];
    readonly lines?: readonly Line[];
    readonly level: 0 | 1;
    // Which slivers to be rid of once this is drawn: the dark ones or the lit ones.
    readonly slivers?: 0 | 1;
}

// Squares to a unit, which is enough because the light fades over more than one of them.
const SCALE = 2;
const [WIDE, DEEP] = [LAMPED.width * SCALE, LAMPED.depth * SCALE];
// Whatever is narrower than this between two others belongs to them.
const NARROW = 3;
const ROAD_WIDTH = 1.2;
const LIT_WAY_WIDTH = 2.4;
const TRAM_ROAD_WIDTH = 2.6;
// The trams' far stop belongs to the parking structures, which stay lit.
const BY_THE_PARK = 4;
const YARD = 0.8;

const column = (x: number) => (x - LAMPED.x) * SCALE - 0.5;
const row = (z: number) => (z - LAMPED.z) * SCALE - 0.5;
const within = (value: number, size: number) => Math.min(Math.max(value, 0), size - 1);

function fillArea(grid: Float32Array, outline: Flat, level: number): void {
    const corners = points(outline);
    const { z0, z1 } = extent(corners);
    for (let j = within(Math.ceil(row(z0)), DEEP); j <= within(Math.floor(row(z1)), DEEP); j++) {
        const z = (j + 0.5) / SCALE + LAMPED.z;
        const crossings = corners
            .flatMap((a, i) => {
                const b = corners.at(i - 1) ?? a;
                if (a.y > z === b.y > z) return [];
                return [column(a.x + ((b.x - a.x) * (z - a.y)) / (b.y - a.y))];
            })
            .sort((a, b) => a - b);
        for (let i = 0; i + 1 < crossings.length; i += 2) {
            const [from = 0, to = 0] = crossings.slice(i, i + 2);
            const [start, end] = [Math.max(Math.ceil(from), 0), Math.min(Math.floor(to), WIDE - 1)];
            if (start <= end) grid.fill(level, j * WIDE + start, j * WIDE + end + 1);
        }
    }
}

function drawLine(grid: Float32Array, [line, width]: Line, level: number): void {
    const reach = (width / 2) * SCALE;
    for (const [a, b] of segments(line)) {
        const [ax, ay] = [column(a.x), row(a.y)];
        const [dx, dy] = [column(b.x) - ax, row(b.y) - ay];
        const [left, right] = [Math.min(ax, ax + dx) - reach, Math.max(ax, ax + dx) + reach];
        const [top, bottom] = [Math.min(ay, ay + dy) - reach, Math.max(ay, ay + dy) + reach];
        for (let j = Math.max(Math.ceil(top), 0); j <= Math.min(bottom, DEEP - 1); j++) {
            for (let i = Math.max(Math.ceil(left), 0); i <= Math.min(right, WIDE - 1); i++) {
                const share = ((i - ax) * dx + (j - ay) * dy) / (dx * dx + dy * dy || 1);
                const t = Math.min(Math.max(share, 0), 1);
                if (Math.hypot(ax + dx * t - i, ay + dy * t - j) <= reach)
                    grid[j * WIDE + i] = level;
            }
        }
    }
}

const REACH = Math.round((NARROW / 2) * SCALE);
const STEPS = [1, WIDE] as const;

// Widens whatever is at `level` by the reach on every side.
function widened(grid: Float32Array, level: 0 | 1): Float32Array {
    return STEPS.reduce<Float32Array>((from, step) => {
        const to = from.slice();
        for (let i = 0; i < from.length; i++) {
            if (from[i] !== level) continue;
            // Inside an area there is nothing left to widen
            if (from[i - step] === level && from[i + step] === level) continue;
            for (let k = Math.max(i - REACH * step, i % step); k <= i + REACH * step; k += step)
                if (k < to.length) to[k] = level;
        }
        return to;
    }, grid);
}
// Rids the plan of lit slivers between two venues, or of dark ones between two lots.
const withoutSlivers = (grid: Float32Array, of: 0 | 1) =>
    of ? widened(widened(grid, 0), 1) : widened(widened(grid, 1), 0);

function softened(grid: Float32Array): Float32Array {
    let from = grid;
    for (const step of [...STEPS, ...STEPS, ...STEPS]) {
        const to = from.slice();
        for (let i = step; i < from.length - step; i++)
            to[i] = ((from[i - step] ?? 1) + (from[i] ?? 1) * 2 + (from[i + step] ?? 1)) / 4;
        from = to;
    }
    return from;
}

// Later layers lie over earlier ones, on a town that is lit all night.
export function lateLight(layers: readonly Layer[]): LateLight {
    const hard = layers.reduce<Float32Array>(
        (under, { areas = [], lines = [], level, slivers }) => {
            areas.forEach((area) => fillArea(under, area, level));
            lines.forEach((line) => drawLine(under, line, level));
            return slivers === undefined ? under : withoutSlivers(under, slivers);
        },
        new Float32Array(WIDE * DEEP).fill(1),
    );
    const grid = softened(hard);
    const cell = (i: number, j: number) => grid[within(j, DEEP) * WIDE + within(i, WIDE)] ?? 1;
    return {
        at(x, z) {
            const [i, j] = [column(x), row(z)];
            const [left, top] = [Math.floor(i), Math.floor(j)];
            const [across, down] = [i - left, j - top];
            const level = (k: number) => cell(left, k) * (1 - across) + cell(left + 1, k) * across;
            return level(top) * (1 - down) + level(top + 1) * down;
        },
        texture() {
            const bytes = Uint8Array.from(grid, (value) => Math.round(value * 255));
            const texture = new DataTexture(bytes, WIDE, DEEP, RedFormat);
            texture.magFilter = texture.minFilter = LinearFilter;
            texture.needsUpdate = true;
            return texture;
        },
    };
}

function tramRoadByThePark({ surroundings: { tramway }, grounds }: ResortMap): readonly Line[] {
    const edges = grounds.closing.flatMap((outline) => segments(outline));
    return segments([...tramway, ...tramway.slice(0, 2)])
        .filter(([a, b]) => {
            const middle = a.clone().add(b).divideScalar(2);
            return edges.some(([from, to]) => {
                const side = to.clone().sub(from);
                const share = middle.clone().sub(from).dot(side) / (side.lengthSq() || 1);
                const nearest = from.clone().addScaledVector(side, Math.min(Math.max(share, 0), 1));
                return nearest.distanceTo(middle) < BY_THE_PARK;
            });
        })
        .map(([a, b]) => [[a.x, a.y, b.x, b.y], TRAM_ROAD_WIDTH]);
}

// A lamp goes down with the parks if it stands on the grounds of what closes, unless it lights cars, the way to them or work.
export function planLateLight(map: ResortMap): LateLight {
    const { parking, streets, surroundings, grounds } = map;
    const wide = (lines: readonly Flat[], width: number) =>
        lines.map((line): Line => [line, width]);
    return lateLight([
        { level: 0, areas: grounds.closing, slivers: 1 },
        {
            level: 1,
            areas: [...parking, ...surroundings.parking],
            lines: wide(surroundings.roads, ROAD_WIDTH),
            slivers: 0,
        },
        {
            level: 1,
            areas: grounds.workshops.map((outline) => grown(outline, YARD)),
            lines: wide(grounds.litWays, LIT_WAY_WIDTH),
        },
        { level: 0, lines: tramRoadByThePark(map) },
        { level: 1, lines: streets.map(({ line, lanes }): Line => [line, lanes * LANE + 1.2]) },
    ]);
}
