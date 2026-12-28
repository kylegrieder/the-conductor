import type { FenceKind, Flat, ResortMap } from '../page/map/types';
import { contains, grown, points, segments } from '../page/scene/outline';
import { LANE } from '../page/scene/streets';
import type { OsmElement } from './build-map';
import { lineLength, project, simplify, type GeoPoint, type Point } from './map-geometry';

type Ways = Pick<ResortMap, 'paths' | 'plazas' | 'roads' | 'railroad'> & {
    readonly buildings: readonly { readonly outline: Flat }[];
    readonly tramway: Flat;
    // Where the buses, the parades and the boats run.
    readonly routes: readonly Flat[];
    readonly streets: readonly { readonly lanes: number; readonly line: Flat }[];
    readonly outerRoads: readonly Flat[];
    readonly outerPaths: readonly Flat[];
};
type Fence = ResortMap['fences'][number];

const STEP = 0.08;
const [SHORTEST, SHORTEST_LOW] = [0.35, 1.2];
// Half the width that each kind of way needs, in map units.
const [WALK, OUTER_WALK, ROAD, RAILS, TRAM] = [0.28, 0.2, 0.34, 0.2, 0.3];
// East of the boulevard the town's lots are not drawn, so a fence there would part nothing.
const TOWN = 33;
// The parks and the ground between them, beyond which a low rail is too small to be worth drawing.
const PARKS = { west: -46, east: 31, north: -81, south: 62 } as const;

const twentieths = (line: readonly Point[]): Flat =>
    line.flat().map((value) => Math.round(value * 20) / 20 || 0);
const lengthOf = (line: Flat) =>
    segments(line).reduce((sum, [from, to]) => sum + from.distanceTo(to), 0);

const inParks = ([x = 0, z = 0]: Flat) =>
    x > PARKS.west && x < PARKS.east && z > PARKS.north && z < PARKS.south;

function finely(line: readonly Point[]): readonly Point[] {
    return line.flatMap((to, i) => {
        const from = line[i - 1];
        if (!from) return [to];
        const count = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / STEP));
        return Array.from({ length: count }, (_, step): Point => {
            const share = (step + 1) / count;
            return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
        });
    });
}

// Whether a spot lies on any of some lines, which are first narrowed to those near a fence.
function onLines(lines: readonly Flat[], half: number, near: readonly Point[]) {
    const [xs, zs] = [near.map(([x]) => x), near.map(([, z]) => z)];
    const [west, east] = [Math.min(...xs) - half, Math.max(...xs) + half];
    const [north, south] = [Math.min(...zs) - half, Math.max(...zs) + half];
    const pieces = lines.flatMap(segments).filter(([a, b]) => {
        const apart = Math.max(a.x, b.x) < west || Math.min(a.x, b.x) > east;
        return !apart && Math.max(a.y, b.y) > north && Math.min(a.y, b.y) < south;
    });
    return ([x, z]: Point) =>
        pieces.some(([a, b]) => {
            const [dx, dz] = [b.x - a.x, b.y - a.y];
            const along = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
            const share = Math.min(1, Math.max(0, along));
            return Math.hypot(a.x + dx * share - x, a.y + dz * share - z) < half;
        });
}

function openRuns(line: readonly Point[], blocked: (at: Point) => boolean) {
    const runs: Point[][] = [[]];
    for (const at of finely(line)) {
        if (blocked(at)) runs.push([]);
        else runs.at(-1)?.push(at);
    }
    return runs.filter((run) => run.length > 1 && lineLength(run) > SHORTEST);
}

// Walls and fences, open wherever guests, trains and drivers go through them, except for the gates
// that are placed by hand.
export function buildFences(
    barriers: readonly OsmElement[],
    chosen: Readonly<Record<string, FenceKind>>,
    ways: Ways,
    unmapped: readonly { readonly kind: FenceKind; readonly line: readonly Point[] }[] = [],
): readonly Fence[] {
    const known = (point: GeoPoint | null): point is GeoPoint => point !== null;
    const solid = ways.buildings.map(({ outline }) => points(outline));
    const plazas = ways.plazas.map((outline) => points(grown(outline, -0.12)));
    const mapped = barriers.flatMap(({ id, type, geometry }) => {
        const kind = type === 'way' ? chosen[id] : undefined;
        const line = (geometry ?? []).filter(known).map(project);
        return kind && line.length > 1 ? [{ kind, line }] : [];
    });
    const cut = mapped.flatMap(({ kind, line }) => {
        const checks = [
            onLines(ways.paths, WALK, line),
            onLines([...ways.roads, ...ways.outerRoads], ROAD, line),
            onLines(ways.outerPaths, OUTER_WALK, line),
            ...ways.streets.map((street) =>
                onLines([street.line], (street.lanes * LANE) / 2 + 0.1, line),
            ),
            onLines([ways.railroad], RAILS, line),
            onLines([ways.tramway, ...ways.routes], TRAM, line),
            ([x, z]: Point) => [...solid, ...plazas].some((corners) => contains(corners, x, z)),
        ];
        return openRuns(line, (at) => checks.some((check) => check(at))).map((run) => ({
            kind,
            line: twentieths(simplify(run, 0.07)),
        }));
    });
    return [
        ...cut.filter(
            ({ kind, line }) =>
                (kind !== 'low' || lengthOf(line) > SHORTEST_LOW) &&
                ((kind !== 'low' && kind !== 'rail') || inParks(line)) &&
                (line[0] ?? 0) < TOWN,
        ),
        ...unmapped.map(({ kind, line }) => ({ kind, line: twentieths(line) })),
    ];
}
