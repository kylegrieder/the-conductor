import type { Flat, Street, StreetKind } from '../page/map/types';
import type { OsmElement } from './build-map';
import { lineLength, project, simplify, touching, type GeoPoint, type Point } from './map-geometry';

const KINDS: Readonly<Record<string, StreetKind>> = {
    motorway: 'freeway',
    trunk: 'freeway',
    primary: 'avenue',
    secondary: 'avenue',
    tertiary: 'street',
};
const USUAL_LANES: Readonly<Record<StreetKind, number>> = { freeway: 5, avenue: 3, street: 2 };
// These lead to back streets that are left out, so they would stop in the middle of nowhere.
const LOOSE_ENDS = /Manchester|Clementine/;
const SCENE = { x0: -108, x1: 88, z0: -112, z1: 88 } as const;
const TOLERANCE = 0.06;
const SHORTEST = 4;
const LANE_WIDTH = 0.35;
const TRUNK = 0.05;

const pairs = (flat: Flat): Point[] =>
    Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] ?? 0, flat[i * 2 + 1] ?? 0]);

function distanceToPart([x, z]: Point, [ax, az]: Point, [bx, bz]: Point): number {
    const [dx, dz] = [bx - ax, bz - az];
    const along = ((x - ax) * dx + (z - az) * dz) / Math.max(dx * dx + dz * dz, 1e-9);
    const share = Math.min(Math.max(along, 0), 1);
    return Math.hypot(ax + dx * share - x, az + dz * share - z);
}

interface Piece extends Omit<Street, 'line'> {
    readonly name: string;
    readonly points: readonly Point[];
}

// Turning back further than this is the far side of a divided road.
const SHARPEST_TURN = 0;
const COMPASS = /^(North|South|East|West) /;

const round2 = (value: number) => Math.round(value * 100) / 100 || 0;
const inScene = ([x, z]: Point) => x > SCENE.x0 && x < SCENE.x1 && z > SCENE.z0 && z < SCENE.z1;

// Long straight streets have few points, so they are cut finely before their ends are dropped.
function clipped(points: readonly Point[]): readonly (readonly Point[])[] {
    const fine = points.flatMap((from, i): Point[] => {
        const to = points[i + 1];
        if (!to) return [from];
        const steps = Math.max(Math.ceil(lineLength([from, to]) / 4), 1);
        return Array.from({ length: steps }, (_, step) => {
            const share = step / steps;
            return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
        });
    });
    const runs: Point[][] = [[]];
    for (const point of fine) {
        if (inScene(point)) runs.at(-1)?.push(point);
        else if (runs.at(-1)?.length) runs.push([]);
    }
    return runs.filter((run) => run.length > 1);
}

function pieceOf({ type, tags = {}, geometry = [] }: OsmElement): Piece[] {
    const kind = KINDS[tags.highway ?? ''];
    if (type !== 'way' || !kind || LOOSE_ENDS.test(tags.name ?? '')) return [];
    const points = geometry.filter((point): point is GeoPoint => point !== null).map(project);
    const lanes = Number.parseInt(tags.lanes ?? '', 10) || USUAL_LANES[kind];
    const oneWay = tags.oneway === 'yes' || kind === 'freeway';
    return clipped(points).map((run) => ({
        kind,
        lanes,
        oneWay,
        name: (tags.name ?? '').replace(COMPASS, ''),
        points: run,
    }));
}

// Turning lanes come and go at every junction, so a joined street keeps its usual width.
function widestFor(pieces: readonly Piece[]): number {
    const lengths = new Map<number, number>();
    for (const { lanes, points } of pieces) {
        lengths.set(lanes, (lengths.get(lanes) ?? 0) + lineLength(points));
    }
    return [...lengths].toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? 2;
}

// Joins only where one piece ends and the next begins, which keeps the direction of travel.
function follows({ points: a }: Piece, { points: b }: Piece): boolean {
    const [before, end, start, after] = [a.at(-2), a.at(-1), b[0], b[1]];
    if (!before || !end || !start || !after || !touching(end, start)) return false;
    const ahead = [end[0] - before[0], end[1] - before[1]] as const;
    const next = [after[0] - start[0], after[1] - start[1]] as const;
    return ahead[0] * next[0] + ahead[1] * next[1] > SHARPEST_TURN;
}

function chains(pieces: readonly Piece[]): readonly (readonly Piece[])[] {
    const left = [...pieces];
    const take = (matches: (piece: Piece) => boolean) => {
        const found = left.findIndex(matches);
        return found < 0 ? undefined : left.splice(found, 1)[0];
    };
    const done: (readonly Piece[])[] = [];
    for (let first = left.shift(); first; first = left.shift()) {
        const chain = [first];
        const { name, kind, oneWay } = first;
        const same = (piece: Piece) =>
            piece.name === name && piece.kind === kind && piece.oneWay === oneWay;
        for (;;) {
            const [head, tail] = [chain[0] ?? first, chain.at(-1) ?? first];
            const next = take((piece) => same(piece) && follows(tail, piece));
            if (next) {
                chain.push(next);
                continue;
            }
            const before = take((piece) => same(piece) && follows(piece, head));
            if (!before) break;
            chain.unshift(before);
        }
        done.push(chain);
    }
    return done;
}

export function buildStreets(elements: readonly OsmElement[]): readonly Street[] {
    return chains(elements.flatMap(pieceOf)).flatMap((chain): Street[] => {
        const [first] = chain;
        const all = chain.flatMap(({ points }, i) => (i ? points.slice(1) : points));
        if (!first || lineLength(all) < SHORTEST) return [];
        const line = simplify(all, TOLERANCE).flat().map(round2);
        const { kind, oneWay } = first;
        const widest = widestFor(chain);
        // A middle lane would run along the painted centre line.
        const lanes = oneWay ? widest : Math.max(widest - (widest % 2), 2);
        return [{ kind, lanes, oneWay, line }];
    });
}

export function clearOf(streets: readonly Street[], trees: Flat): Flat {
    const parts = streets.flatMap(({ line, lanes }) => {
        const corners = pairs(line);
        const half = (lanes * LANE_WIDTH) / 2 + TRUNK;
        return corners.slice(1).map((to, i) => ({ from: corners[i] ?? to, to, half }));
    });
    const inRoad = (tree: Point) =>
        parts.some(({ from, to, half }) => distanceToPart(tree, from, to) < half);
    return pairs(trees)
        .filter((tree) => !inRoad(tree))
        .flat();
}
