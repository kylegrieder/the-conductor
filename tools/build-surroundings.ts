import type { Flat, GreenKind, ResortMap, Surroundings } from '../page/map/types';
import { inResort, type OsmElement } from './build-map';
import { clearOf } from './build-streets';
import {
    area,
    bounds,
    flat,
    lineLength,
    project,
    simplify,
    touching,
    type GeoPoint,
    type Point,
} from './map-geometry';
import { DRAWN_BY_HAND, EXTRA_LOTS, TRAM_WAYS } from './surrounding-looks';

type Heights = Readonly<Record<string, number>>;
type Tags = Readonly<Record<string, string>>;
interface Way {
    readonly id: number;
    readonly tags: Tags;
    readonly points: readonly Point[];
    readonly closed: boolean;
}

const REGION = { west: -101, east: 57, north: -98, south: 80 } as const;
// The hotels and structures of the resort itself, where every walk and lawn is worth drawing.
const GROUNDS = { west: -92, east: -46, north: -82, south: 66 } as const;
const SMALLEST_BUILDING = 0.6;
const HOUSE = /^(house|garage|garages|detached|residential|apartments)$/;

const middleOf = (line: readonly Point[]): Point => {
    const { x, z } = bounds(line);
    return [x, z];
};
const within = ([x, z]: Point, { west, east, north, south }: Record<keyof typeof REGION, number>) =>
    x > west && x < east && z > north && z < south;

function outlineOf({ points }: Way, tolerance: number, smallest: number): Flat | undefined {
    const corners = simplify(points.slice(0, -1), tolerance);
    return corners.length > 2 && area(corners) > smallest ? flat(corners) : undefined;
}

function waysOf(elements: readonly OsmElement[]): readonly Way[] {
    const known = (point: GeoPoint | null): point is GeoPoint => point !== null;
    return elements.flatMap(({ type, id, tags = {}, geometry, members = [] }): Way[] => {
        // Only the outer edge of a grouped building shows from outside.
        const outers = members.filter(({ role }) => role === 'outer');
        const grouped = type === 'relation' && tags.building ? outers : [];
        const lines = type === 'way' ? [geometry ?? []] : grouped.map((outer) => outer.geometry);
        return lines.flatMap((line = []) => {
            const points = line.filter(known).map(project);
            const closed = points.length > 3 && touching(points[0], points.at(-1));
            const seen = points.length > 1 && within(middleOf(points), REGION);
            return seen && !inResort(points) ? [{ id, tags, points, closed }] : [];
        });
    });
}

const isHotel = ({ building, tourism }: Tags) => building === 'hotel' || tourism === 'hotel';

function heightOf({ height, 'building:levels': levels, ...tags }: Tags, footprint: number): number {
    const mapped = parseFloat(height ?? '') || parseFloat(levels ?? '') * 3.4;
    const guess = isHotel(tags) ? 11 : Math.min(9, 4 + Math.sqrt(footprint) * 0.9);
    return Math.round(mapped || guess) / 10;
}

function findBuildings(ways: readonly Way[], heights: Heights): Surroundings['buildings'] {
    return ways.flatMap((way) => {
        const { id, tags, points, closed } = way;
        const kind = tags.building;
        if (!kind || !closed || HOUSE.test(kind) || DRAWN_BY_HAND.has(id)) return [];
        const outline = outlineOf(way, 0.32, SMALLEST_BUILDING);
        if (!outline) return [];
        const known = heights[id];
        const height = known ? Math.round(known) / 10 : heightOf(tags, area(points));
        const style = isHotel(tags) ? 'motel' : kind === 'roof' ? 'canopy' : undefined;
        return [{ height, outline, ...(style && ({ style } as const)) }];
    });
}

// Each house as the two far corners of a plain box, because hundreds of them are only a backdrop.
const findHouses = (ways: readonly Way[]): Flat =>
    ways
        .filter(({ tags, points }) => {
            return HOUSE.test(tags.building ?? '') && area(points) > SMALLEST_BUILDING;
        })
        .flatMap(({ points }) => {
            const { x, z, halfWidth, halfDepth } = bounds(points);
            const [wide, deep] = [halfWidth * 0.92, halfDepth * 0.92];
            return flat([
                [x - wide, z - deep],
                [x + wide, z + deep],
            ]);
        });

// Lanes on the upper floors of a parking structure are not roads on the ground.
const isUpstairs = ({ level, layer, covered, tunnel }: Tags) =>
    Number(level) > 0 || Number(layer) > 0 || covered === 'yes' || Boolean(tunnel);

function findRoads(ways: readonly Way[]): readonly Flat[] {
    return ways
        .filter(({ tags }) => /^(service|residential|unclassified)$/.test(tags.highway ?? ''))
        .filter(({ tags }) => tags.service !== 'parking_aisle' && !tags.building)
        .filter(({ tags }) => !isUpstairs(tags))
        .map(({ points }) => simplify(points, 0.12))
        .filter((line) => lineLength(line) > 1.5)
        .map(flat);
}

const onGrounds = ({ points }: Way) => within(middleOf(points), GROUNDS);
const isWalk = ({ tags, closed }: Way) =>
    !closed &&
    /^(footway|path|pedestrian)$/.test(tags.highway ?? '') &&
    !/^(sidewalk|crossing|access_aisle|traffic_island)$/.test(tags.footway ?? '');

function greenKind({ landuse, leisure, natural }: Tags): GreenKind | undefined {
    if (landuse === 'forest') return 'wood';
    if (natural === 'scrub') return 'scrub';
    return landuse === 'grass' || leisure === 'garden' ? 'grass' : undefined;
}

function findGreen(ways: readonly Way[]): Surroundings['green'] {
    return ways.flatMap((way) => {
        const kind = way.closed ? greenKind(way.tags) : undefined;
        const outline = kind && outlineOf(way, 0.22, onGrounds(way) ? 0.5 : 2.5);
        return outline ? [{ kind, outline }] : [];
    });
}

function areas(
    ways: readonly Way[],
    wanted: (way: Way) => boolean,
    smallest: number,
): readonly Flat[] {
    return ways
        .filter((way) => way.closed && wanted(way))
        .map((way) => outlineOf(way, 0.08, smallest))
        .filter((outline) => outline !== undefined);
}

// A closed loop, given once round without repeating its first point.
export function tramLoop(elements: readonly OsmElement[]): Flat {
    const byId = new Map(elements.filter(({ type }) => type === 'way').map((way) => [way.id, way]));
    const loop = TRAM_WAYS.flatMap(({ way, back }) => {
        const line = byId.get(way)?.geometry?.flatMap((point) => (point ? [project(point)] : []));
        if (!line?.length) throw new Error(`The tram uses map way ${way}, which is gone`);
        return (back ? line.toReversed() : line).slice(0, -1);
    });
    return simplify(loop, 0.02)
        .flat()
        .map((value) => Math.round(value * 100) / 100);
}

function spotsOf(elements: readonly OsmElement[], key: string, value: string): readonly Point[] {
    return elements
        .flatMap(({ type, tags, lon, lat }) => {
            const placed = type === 'node' && lon !== undefined && lat !== undefined;
            return placed && tags?.[key] === value ? [project({ lon, lat })] : [];
        })
        .filter((spot) => within(spot, REGION));
}

export function buildSurroundings(
    elements: readonly OsmElement[],
    streets: ResortMap['streets'],
    heights: Heights = {},
): Surroundings {
    const ways = waysOf(elements);
    const crossings = elements
        .filter(({ tags }) => tags?.footway === 'crossing')
        .map(({ geometry }) => geometry?.flatMap((point) => (point ? [project(point)] : [])) ?? [])
        .map((line) => simplify(line, 1))
        .filter((line) => lineLength(line) > 0.9 && within(middleOf(line), REGION));
    return {
        buildings: findBuildings(ways, heights),
        houses: findHouses(ways),
        roads: findRoads(ways),
        paths: ways
            .filter((way) => isWalk(way) && onGrounds(way) && !isUpstairs(way.tags))
            .map(({ points }) => simplify(points, 0.1))
            .filter((line) => lineLength(line) > 0.8)
            .map(flat),
        plazas: areas(ways, (way) => way.tags.highway === 'pedestrian' && onGrounds(way), 0.3),
        parking: [
            ...areas(ways, ({ tags }) => tags.amenity === 'parking' && !tags.building, 2),
            ...EXTRA_LOTS,
        ],
        green: findGreen(ways),
        pools: areas(
            ways,
            ({ tags }) => tags.leisure === 'swimming_pool' || tags.natural === 'water',
            0.1,
        ),
        crossings: crossings.map(flat),
        signals: flat(spotsOf(elements, 'highway', 'traffic_signals')),
        trees: clearOf(
            streets,
            flat(spotsOf(elements, 'natural', 'tree').filter((spot) => !inResort([spot]))),
        ),
        tramway: tramLoop(elements),
    };
}
