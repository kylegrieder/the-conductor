import type { OldAreaKind, OldPark, OldWayKind } from '../page/1955/old-park';
import type { Flat } from '../page/map/types';
import { grown } from '../page/scene/outline';
import { fine, project, simplify, stitch, touching, type Point } from './map-geometry';
import {
    AREAS,
    AUTOPIA,
    CANAL,
    CANAL_WIDTH,
    CASEY,
    EARTH_LOTS,
    LAGOON,
    LAGOON_ISLAND,
    LOTS,
    POND,
    SPOTS,
    WAYS,
} from './places-1955';

// What tools/ohm-1955.json keeps of OpenHistoricalMap, as longitudes and latitudes by turns.
export interface OldMapExtract {
    readonly ways: readonly { readonly id: number; readonly line: Flat }[];
    readonly relations: readonly {
        readonly id: number;
        readonly members: readonly { readonly role: string; readonly line: Flat }[];
    }[];
}

const [RAILROAD, RIVERS, JUNGLE] = [2739777, 2739852, 2740001];
const MOAT = 200179098;
const HALLS = {
    fantasy: [200179984, 200179985],
    tomorrow: [199377420, 200180062],
    frontier: [200183847],
} as const;
// Round the hub, round its middle and round the carrousel.
const HUB_RINGS = [200178812, 200180060];
const CARROUSEL_RING = 200183824;
const FRONT_LOTS = [200178748, 200178749];
const HOTEL_LOTS = [200179968, 200179969, 200179970];
const HOTEL = [200179971, ...Array.from({ length: 13 }, (_, i) => 200233732 + i)];
const STREETS: readonly (readonly [OldWayKind, width: number, ids: readonly number[]])[] = [
    ['paved', 1.7, [200178811, 200178868]],
    ['paved', 1, [200178865, 200178881, 200178894, 200183822, 200183823, 200183848, 200184731]],
    ['paved', 0.8, [200178869, 200178871, 200178893, 200179096, 200179097, 200179987]],
    ['rose', 1.9, HUB_RINGS],
    ['paved', 1.1, [CARROUSEL_RING]],
    ['dirt', 0.8, [200184733]],
    ['drive', 1.1, [200179145]],
];

const TIDY = 0.05;

function pointsOf(line: Flat): readonly Point[] {
    return Array.from({ length: line.length / 2 }, (_, i) =>
        project({ lon: line[i * 2] ?? 0, lat: line[i * 2 + 1] ?? 0 }),
    );
}

const openRing = (ring: readonly Point[]) =>
    touching(ring[0], ring.at(-1)) ? ring.slice(0, -1) : ring;

// A ring is halved first, because its two ends touch and would leave nothing to simplify towards.
function tidyRing(ring: readonly Point[]): Flat {
    const corners = openRing(ring);
    const half = Math.floor(corners.length / 2);
    const [first] = corners;
    if (!first) return [];
    const [there, back] = [corners.slice(0, half + 1), [...corners.slice(half), first]];
    return fine([...simplify(there, TIDY).slice(0, -1), ...simplify(back, TIDY).slice(0, -1)]);
}

function readerOf(extract: OldMapExtract) {
    const way = (id: number): readonly Point[] => {
        const found = extract.ways.find((each) => each.id === id);
        if (!found) throw new Error(`The extract has no way ${id}`);
        return pointsOf(found.line);
    };
    const rings = (id: number, role: string): readonly Flat[] => {
        const members = extract.relations.find((each) => each.id === id)?.members ?? [];
        const lines = members.filter((member) => member.role === role);
        if (!lines.length) throw new Error(`The extract has no ${role} lines in ${id}`);
        return stitch(lines.map(({ line }) => pointsOf(line))).map(tidyRing);
    };
    return { way, ring: (id: number) => tidyRing(way(id)), rings };
}

const pairs = (line: Flat): readonly Point[] =>
    Array.from({ length: line.length / 2 }, (_, i) => [line[i * 2] ?? 0, line[i * 2 + 1] ?? 0]);

// Cuts the corners of an outline drawn by hand, twice over, so that its banks run in curves.
function curved(outline: Flat, passes = 2): Flat {
    const corners = pairs(outline);
    if (!passes) return fine(corners);
    const cut = corners.flatMap(([x, z], i) => {
        const [nextX, nextZ] = corners[(i + 1) % corners.length] ?? [x, z];
        return [0.25, 0.75].flatMap((share) => [x + (nextX - x) * share, z + (nextZ - z) * share]);
    });
    return curved(cut, passes - 1);
}

function water({ ring, rings }: ReturnType<typeof readerOf>): OldPark['water'] {
    const relation = (id: number) => {
        const [outline] = rings(id, 'outer');
        return { outline: outline ?? [], holes: rings(id, 'inner') };
    };
    return [
        { kind: 'river', ...relation(RIVERS) },
        { kind: 'jungle', ...relation(JUNGLE) },
        { kind: 'moat', outline: ring(MOAT), holes: [] },
        {
            kind: 'canal',
            outline: curved(grown(CANAL, CANAL_WIDTH / 2)),
            holes: [curved(grown(CANAL, -CANAL_WIDTH / 2))],
        },
        { kind: 'lagoon', outline: curved(LAGOON), holes: [LAGOON_ISLAND] },
        { kind: 'pond', outline: curved(POND), holes: [] },
    ];
}

const placedWays = WAYS.map(([kind, width, line]) => ({ kind, width, line }));
const placedAreas = AREAS.map(([kind, outline]): { kind: OldAreaKind; outline: Flat } => ({
    kind,
    outline,
}));

export function park1955(extract: OldMapExtract): OldPark {
    const reader = readerOf(extract);
    const { way, ring, rings } = reader;
    const [railroad = []] = rings(RAILROAD, '');
    const mapped = STREETS.flatMap(([kind, width, ids]) =>
        ids.map((id) => ({ kind, width, line: fine(simplify(way(id), TIDY)) })),
    );
    return {
        version: 1,
        railroad,
        casey: CASEY,
        autopia: AUTOPIA,
        water: water(reader),
        ways: [...mapped, ...placedWays],
        areas: placedAreas,
        halls: {
            fantasy: HALLS.fantasy.map(ring),
            tomorrow: HALLS.tomorrow.map(ring),
            frontier: HALLS.frontier.map(ring),
        },
        lots: [...FRONT_LOTS.map(ring), ...LOTS, ...HOTEL_LOTS.map(ring)],
        earthLots: EARTH_LOTS,
        hotel: HOTEL.map(ring),
        spots: SPOTS,
    };
}
