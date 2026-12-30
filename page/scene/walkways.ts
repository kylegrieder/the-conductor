import { Vector2 } from 'three';

import type { ResortMap } from '../map/types';
import { contains, extent, points, ring } from './outline';
import { hotelPaths, hotelPlazas, onHotelGrounds } from './resort-grounds';
import { standingOn } from './cleared';
import { bridgeWidth, EXTRA_WALKS, OVAL_WALK } from './raised-ways';

export interface Link {
    readonly to: number;
    readonly length: number;
    // How often guests take this way, set so that crowds spread evenly over the ground.
    readonly pull: number;
    readonly width: number;
    readonly under?: true;
}
export interface Walkways {
    readonly at: readonly Vector2[];
    readonly links: readonly (readonly Link[])[];
}

export const PATH_WIDTH = 0.7;
// The hotels' paths are drawn no wider than this.
export const HOTEL_PATH = 0.3;
// How wide a line guests keep to on the oval, and how far from a bridge's rails they stay.
const OVAL_LINE = 0.32;
const FROM_RAILS = 0.06;
const LONGEST_LINK = 0.9;
const SAME_PLACE = 0.02;
const PLAZA_STEP = 0.7;
const PLAZA_REACH = PLAZA_STEP * 1.5;
// Guests keep closer together where a plaza ends.
const EDGE_WIDTH = 0.2;
const AROUND = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * 0.35, z * 0.35] as const));
// Paths that nearly meet do meet, because the map ends many of them at the edge of a plaza.
const NEARLY_MEETS = 0.6;

type Busyness = (x: number, z: number) => number;
interface Way {
    readonly line: readonly Vector2[];
    readonly width?: number;
    readonly weight?: number;
    readonly under?: true;
}

const CELL = 1.2;
// Finds what lies near a point without looking at every other point.
export function nearby(): {
    add(index: number, at: Vector2): void;
    near(at: Vector2, reach: number): readonly number[];
} {
    const cells = new Map<string, { index: number; at: Vector2 }[]>();
    const cell = (value: number) => Math.floor(value / CELL);
    return {
        add(index, at) {
            const key = `${cell(at.x)},${cell(at.y)}`;
            const held = cells.get(key);
            if (held) held.push({ index, at });
            else cells.set(key, [{ index, at }]);
        },
        near(at, reach) {
            const found: number[] = [];
            for (let i = cell(at.x - reach); i <= cell(at.x + reach); i++)
                for (let j = cell(at.y - reach); j <= cell(at.y + reach); j++)
                    for (const held of cells.get(`${i},${j}`) ?? [])
                        if (held.at.distanceTo(at) <= reach) found.push(held.index);
            return found;
        },
    };
}

function waysOf(map: ResortMap): readonly Way[] {
    const stands = standingOn(map);
    return [
        ...map.paths.map((path) => ({ line: points(path) })),
        ...hotelPaths(map).map((path) => ({ line: points(path), width: HOTEL_PATH })),
        ...OVAL_WALK.map(([from, to]) => ({
            line: [new Vector2(...from), new Vector2(...to)],
            width: OVAL_LINE,
        })),
        ...EXTRA_WALKS.filter(({ line }) => line.every(([x, z]) => stands(x, z))).map(
            ({ line, ...rest }) => ({
                ...rest,
                line: line.map((spot) => new Vector2(...spot)),
            }),
        ),
    ];
}

// Every path and plaza that guests may use, joined into one network.
function createNetwork() {
    const at: Vector2[] = [];
    const links: Link[][] = [];
    const places = nearby();
    const place = (spot: Vector2): number => {
        const [known] = places.near(spot, SAME_PLACE);
        if (known !== undefined) return known;
        places.add(at.length, spot);
        links.push([]);
        return at.push(spot) - 1;
    };
    const joined = (a: number, b: number) => links[a]?.some(({ to }) => to === b) ?? false;
    const join = (a: number, b: number, link: Omit<Link, 'to' | 'length'>) => {
        const [from, to] = [at[a], at[b]];
        if (a === b || !from || !to || joined(a, b)) return;
        const length = from.distanceTo(to);
        links[a]?.push({ ...link, to: b, length });
        links[b]?.push({ ...link, to: a, length });
    };
    return { at, links, places, place, joined, join };
}
type Network = ReturnType<typeof createNetwork>;

// Lays every path as short links, and returns where the paths end.
function addWays({ at, place, join }: Network, map: ResortMap, busy: Busyness): readonly number[] {
    const ends: number[] = [];
    for (const { line, width, weight = 1, under } of waysOf(map)) {
        let last: number | undefined;
        line.forEach((corner, i) => {
            const before = line[i - 1] ?? corner;
            const steps = Math.max(1, Math.ceil(before.distanceTo(corner) / LONGEST_LINK));
            for (let step = 1; step <= steps; step++) {
                const spot = before.clone().lerp(corner, step / steps);
                const next = place(spot);
                const middle = last === undefined ? spot : spot.clone().lerp(at[last] ?? spot, 0.5);
                const bridge = bridgeWidth(middle.x, middle.y);
                const room = width ?? (bridge ? bridge - 2 * FROM_RAILS : PATH_WIDTH);
                const pull = PATH_WIDTH * weight * busy(middle.x, middle.y);
                if (last !== undefined)
                    join(last, next, { pull, width: room, ...(under && { under }) });
                if (last === undefined || i === line.length - 1) ends.push(next);
                last = next;
            }
        });
    }
    return ends;
}

function addPlaza(network: Network, plaza: ResortMap['plazas'][number], busy: Busyness): void {
    const { at, places, place, join } = network;
    const corners = ring(plaza);
    const { x0, x1, z0, z1 } = extent(corners);
    const first = at.length;
    for (let x = x0 + PLAZA_STEP / 2; x < x1; x += PLAZA_STEP)
        for (let z = z0 + PLAZA_STEP / 2; z < z1; z += PLAZA_STEP)
            if (contains(corners, x, z)) place(new Vector2(x, z));
    for (let i = first; i < at.length; i++) {
        const spot = at[i];
        if (!spot) continue;
        const inside = AROUND.every(([x, z]) => contains(corners, spot.x + x, spot.y + z));
        const width = inside ? PLAZA_STEP : EDGE_WIDTH;
        for (const other of places.near(spot, PLAZA_REACH)) {
            const gap = spot.distanceTo(at[other] ?? spot);
            // Each square of plaza is shared among the four ways that cross it.
            const pull = (PLAZA_STEP ** 2 / 4 / Math.max(gap, 0.1)) * busy(spot.x, spot.y);
            if (other >= first || gap < PLAZA_STEP) join(i, other, { pull, width });
        }
    }
}

// A path that stops just short of another is joined to it.
function joinEnds(network: Network, ends: readonly number[], paths: number, busy: Busyness): void {
    const { at, links, places, joined, join } = network;
    for (const end of ends) {
        const spot = at[end];
        if (!spot) continue;
        const [closest] = places
            .near(spot, NEARLY_MEETS)
            .filter((other) => other !== end && other < paths && !joined(end, other))
            .sort((a, b) => spot.distanceTo(at[a] ?? spot) - spot.distanceTo(at[b] ?? spot));
        if (closest === undefined || (links[end]?.length ?? 0) > 1) continue;
        join(end, closest, { pull: PATH_WIDTH * busy(spot.x, spot.y), width: 0.3 });
    }
}

// Numbers every place by the network that it can be reached in.
function networksOf({ at, links }: Network): number[] {
    const networks = at.map(() => -1);
    at.forEach((_, first) => {
        const waiting = networks[first] === -1 ? [first] : [];
        for (let here = waiting.pop(); here !== undefined; here = waiting.pop()) {
            if (networks[here] !== -1) continue;
            networks[here] = first;
            waiting.push(...(links[here] ?? []).map(({ to }) => to));
        }
    });
    return networks;
}

// Joins the hotels' paths to what they nearly meet, where the closest place to a path's end was on its own path.
function joinNetworks(network: Network, ends: readonly number[], busy: Busyness): void {
    const { at, places, join } = network;
    const networks = networksOf(network);
    const hotels = new Set(networks.filter((_, i) => onHotelGrounds(at[i]?.x ?? 0, at[i]?.y ?? 0)));
    for (const end of ends) {
        const spot = at[end];
        if (!spot) continue;
        const [closest] = places
            .near(spot, NEARLY_MEETS)
            .filter((other) => networks[other] !== networks[end])
            .filter((other) => [end, other].some((i) => hotels.has(networks[i] ?? -1)))
            .sort((a, b) => spot.distanceTo(at[a] ?? spot) - spot.distanceTo(at[b] ?? spot));
        if (closest === undefined) continue;
        join(end, closest, { pull: PATH_WIDTH * busy(spot.x, spot.y), width: 0.3 });
        const [kept, gone] = [networks[end] ?? 0, networks[closest]];
        networks.forEach((id, i) => {
            if (id === gone) networks[i] = kept;
        });
    }
}

export function createWalkways(map: ResortMap, busy: Busyness): Walkways {
    const network = createNetwork();
    const ends = addWays(network, map, busy);
    const paths = network.at.length;
    for (const plaza of [...map.plazas, ...hotelPlazas(map)]) addPlaza(network, plaza, busy);
    joinEnds(network, ends, paths, busy);
    joinNetworks(network, ends, busy);
    return { at: network.at, links: network.links };
}
