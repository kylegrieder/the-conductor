import type { BuildingStyle, Flat, GreenKind, Landmark, ResortMap } from '../page/map/types';
import { contains, points, ringArea } from '../page/scene/outline';
import {
    BACKSTAGE_WAYS,
    BUILDING_STYLES,
    CUT_BRIDGES,
    CUT_OUTLINES,
    CUT_PONDS,
    HIDDEN_WAYS,
    MESA_WAYS,
    NARROW_CANALS,
    PLANK_BRIDGES,
    RAISED_BRIDGES,
    ROAD_BRIDGES,
    TIMBER_BRIDGES,
    MOVED_TREES,
    WALLED_OFF,
} from './building-looks';
import {
    area,
    bounds,
    crossesItself,
    fine,
    isPoint,
    flat,
    lineLength,
    project,
    round1,
    simplify,
    stitch,
    touching,
    type GeoPoint,
    type Point,
} from './map-geometry';
import { PROP_WAYS } from './prop-ways';

export interface OsmElement {
    readonly type: 'node' | 'way' | 'relation';
    readonly id: number;
    readonly tags?: Readonly<Record<string, string>>;
    readonly lon?: number;
    readonly lat?: number;
    readonly geometry?: readonly (GeoPoint | null)[];
    readonly members?: readonly {
        readonly role: string;
        readonly ref?: number;
        readonly geometry?: readonly (GeoPoint | null)[];
    }[];
}
export type RidePlaces = Readonly<
    Record<string, { readonly way: number } | { readonly at: readonly [x: number, z: number] }>
>;

interface Way {
    readonly id: number;
    readonly tags: Readonly<Record<string, string>>;
    readonly points: readonly Point[];
    readonly closed: boolean;
}

const LANDMARKS: Readonly<Record<Landmark, RegExp>> = {
    matterhorn: /^Matterhorn Bobsleds$/,
    space: /^Space Mountain$/,
    butte: /^Willy's Butte$/,
    grizzly: /^Grizzly Peak$/,
    castle: /^Sleeping Beauty Castle$/,
};

const SAMPLES = 24;
const DECK_WIDTH = 0.36;

const isFlat = (outline: Flat | null): outline is Flat => outline !== null;
const isBuilding = ({ id, tags }: Way) =>
    Boolean(tags.building || tags['building:part']) &&
    ![PROP_WAYS, MESA_WAYS, HIDDEN_WAYS].some((known) => known.has(id));

export function inResort(points: readonly Point[]): boolean {
    const x = points.reduce((sum, point) => sum + point[0], 0) / points.length;
    const z = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    return x > -52 && x < 36 && z > -80 && z < 62;
}

function closedOutline(
    outline: readonly Point[],
    tolerance: number,
    smallest: number,
): Flat | null {
    const corners = simplify(outline.slice(0, -1), tolerance);
    return corners.length > 2 && area(corners) > smallest ? flat(corners) : null;
}

// An outline drawn coarsely if that keeps its sides apart, and as finely as it takes otherwise.
function plainOutline({ points: line }: Way, tolerance: number, smallest: number): Flat | null {
    const coarse = closedOutline(line, tolerance, smallest);
    if (!coarse || !crossesItself(coarse)) return coarse;
    const fine = [tolerance, tolerance / 3, tolerance / 9].map((within) =>
        simplify(line.slice(0, -1), within)
            .flat()
            .map((value) => Math.round(value * 100) / 100),
    );
    return fine.find((outline) => !crossesItself(outline)) ?? coarse;
}

function outlineOf(way: Way, tolerance: number, smallest: number): Flat | null {
    return closedOutline(way.points, tolerance, smallest);
}

function landmarkOf(way: Way): Landmark | undefined {
    if (!isBuilding(way)) return undefined;
    const names = Object.keys(LANDMARKS) as Landmark[];
    return names.find((name) => LANDMARKS[name].test(way.tags.name ?? ''));
}

function findLandmarks(ways: readonly Way[]): ResortMap['landmarks'] {
    const place = (name: Landmark) => {
        const [largest] = ways
            .filter((way) => landmarkOf(way) === name)
            .map(({ points }) => bounds(points))
            .sort((a, b) => b.halfWidth - a.halfWidth);
        if (!largest) throw new Error(`The map has no ${name}`);
        const { x, z, halfWidth, halfDepth } = largest;
        return [round1(x), round1(z), round1(halfWidth), round1(halfDepth)] as const;
    };
    return {
        matterhorn: place('matterhorn'),
        space: place('space'),
        butte: place('butte'),
        grizzly: place('grizzly'),
        castle: place('castle'),
    };
}

// Few buildings here have a mapped height, so the rest are guessed from their footprint, in metres.
function buildingHeight(tags: Way['tags'], footprint: number): number {
    const mapped = parseFloat(tags.height ?? '') || parseFloat(tags['building:levels'] ?? '') * 4;
    return round1(Math.max(mapped || Math.min(11, 4 + Math.sqrt(footprint) * 1.2), 2.8) / 10);
}

// Named rocks that carry a building tag, so they get no doors or windows.
const STONE = /^Monstro$/;

function styleOf({ id, tags: { building, name = '', ...tags } }: Way): BuildingStyle | undefined {
    const known = BUILDING_STYLES.get(id);
    if (known) return known;
    if (building === 'hotel' || tags.tourism === 'hotel') return 'offices';
    if (tags.natural || building === 'ruins' || STONE.test(name)) return 'stone';
    const covers = [building, tags['building:part']].some((part) => part === 'roof');
    if (covers || building === 'bridge' || tags.man_made === 'bridge') return 'canopy';
    return tags.man_made || /Marque/.test(name) ? 'plain' : undefined;
}

// A ship's cabin or a statue's base is often mapped as a part of its own.
function isPropPart({ tags, points: corners }: Way, props: readonly Way[]): boolean {
    if (tags.building || !tags['building:part']) return false;
    const { x, z } = bounds(corners);
    return props.some((prop) => contains(points(flat(prop.points)), x, z));
}

// Rockwork is mapped in layers, and the layers are the same hill.
function isBuried({ id, points: corners }: Way, mesas: readonly Way[]): boolean {
    if (CUT_OUTLINES.has(id)) return false;
    const { x, z } = bounds(corners);
    return mesas.some((mesa) => contains(points(flat(mesa.points)), x, z));
}

function findMesas(ways: readonly Way[]): ResortMap['mesas'] {
    return ways.flatMap((way) => {
        const mesa = MESA_WAYS.get(way.id);
        const [cut] = CUT_OUTLINES.get(way.id) ?? [];
        const outline = mesa ? (cut ?? outlineOf(way, 0.07, 0.12)) : null;
        return mesa && outline ? [{ ...mesa, outline }] : [];
    });
}

function findBuildings(ways: readonly Way[]): ResortMap['buildings'] {
    const props = ways.filter(({ id }) => PROP_WAYS.has(id));
    const mesas = ways.filter(({ id }) => MESA_WAYS.has(id));
    return ways
        .filter((way) => isBuilding(way) && way.closed && !landmarkOf(way))
        .filter((way) => !isPropPart(way, props) && !isBuried(way, mesas))
        .flatMap((way) => {
            const whole = outlineOf(way, 0.07, 0.12);
            const outlines = CUT_OUTLINES.get(way.id) ?? (whole ? [whole] : []);
            const footprint = area(simplify(way.points.slice(0, -1), 0.07));
            const style = styleOf(way);
            const height = buildingHeight(way.tags, footprint);
            return outlines.map((outline) => ({ height, outline, ...(style && { style }) }));
        });
}

type Heights = Readonly<Record<string, number>>;
type Drawn = ResortMap['buildings'][number];

// Buildings measured from the air stand as high as they really do, given in metres by way.
function measured(
    elements: readonly OsmElement[],
    ways: readonly Way[],
    heights: Heights,
): (building: Drawn) => Drawn {
    const known = ({ id }: { readonly id: number }) => heights[id] !== undefined;
    const named = (id: number, drawn: ResortMap['buildings']) =>
        drawn.map(({ outline }) => [outline.join(), heights[id]] as const);
    const byOutline = new Map([
        ...ways.filter(known).flatMap((way) => named(way.id, findBuildings([way]))),
        ...elements
            .filter((element) => element.type === 'relation' && known(element))
            .flatMap((group) => named(group.id, findGroupedBuildings([group], ways))),
    ]);
    return (building) => {
        const metres = byOutline.get(building.outline.join());
        return metres === undefined
            ? building
            : { ...building, height: round1(Math.max(metres, 2.8) / 10) };
    };
}

function findProps(ways: readonly Way[]): ResortMap['props'] {
    const buildings = findBuildings(ways);
    return ways.flatMap(({ id, points: corners }) => {
        const prop = PROP_WAYS.get(id);
        if (!prop) return [];
        const { ahead = 0, base: ground, ...looks } = prop;
        const middle = bounds(corners);
        const x = middle.x + Math.sin(prop.turn) * ahead;
        const z = middle.z + Math.cos(prop.turn) * ahead;
        const beneath = buildings.filter((building) => isInside(building, [x, z]));
        const base = ground ?? Math.max(0, ...beneath.map(({ height }) => height));
        return [{ ...looks, x: round1(x), z: round1(z), base }];
    });
}

function rings(members: OsmElement['members'], role: string): readonly (readonly Point[])[] {
    return stitch(
        (members ?? [])
            .filter((member) => member.role === role && member.geometry)
            .map((member) => (member.geometry ?? []).filter(isPoint).map(project)),
    );
}

function covers(outline: readonly Point[], [x, z]: Point): boolean {
    return contains(points(outline.flat()), x, z);
}

// A building with a courtyard or several wings is mapped as a group of outlines.
function findGroupedBuildings(
    elements: readonly OsmElement[],
    ways: readonly Way[],
): ResortMap['buildings'] {
    const drawn = new Set(ways.filter((way) => isBuilding(way) && way.closed).map(({ id }) => id));
    return elements.flatMap(({ type, id, tags, members }) => {
        if (type !== 'relation' || !tags?.building || tags.type !== 'multipolygon') return [];
        if (HIDDEN_WAYS.has(id)) return [];
        const undrawn = members?.filter(({ ref }) => ref === undefined || !drawn.has(ref));
        const outers = rings(undrawn, 'outer').filter(inResort);
        const footprint = outers.reduce((sum, outer) => sum + area(outer), 0);
        const height = buildingHeight(tags, footprint);
        const inners = rings(members, 'inner');
        const known = BUILDING_STYLES.get(id);
        const cut = CUT_OUTLINES.get(id);
        if (cut) return cut.map((outline) => ({ height, outline, ...(known && { style: known }) }));
        return outers.flatMap((outer) => {
            const outline = closedOutline(outer, 0.07, 0.12);
            const holes = inners
                .filter(([corner]) => corner && covers(outer, corner))
                .map((inner) => closedOutline(inner, 0.07, 0.12))
                .filter(isFlat);
            if (!outline) return [];
            return [
                {
                    height,
                    outline,
                    ...(holes.length > 0 && { holes }),
                    ...(known && { style: known }),
                },
            ];
        });
    });
}

type Building = ResortMap['buildings'][number];

function isInside({ outline, holes = [] }: Building, [x, z]: Point): boolean {
    return contains(points(outline), x, z) && !holes.some((hole) => contains(points(hole), x, z));
}

// How much of a building is covered by others, from a grid of sample points.
function coverage(building: Building, others: readonly Building[]): number {
    const { x, z, halfWidth, halfDepth } = bounds(
        points(building.outline).map((corner): Point => [corner.x, corner.y]),
    );
    const steps = Array.from({ length: SAMPLES }, (_, i) => ((i + 0.5) / SAMPLES) * 2 - 1);
    const samples = steps
        .flatMap((across) =>
            steps.map((down): Point => [x + across * halfWidth, z + down * halfDepth]),
        )
        .filter((point) => isInside(building, point));
    const covered = samples.filter((point) => others.some((other) => isInside(other, point)));
    return covered.length / Math.max(samples.length, 1);
}

// How far a part must rise above the rest of its building to be a tower and not a repeat.
const TALLER = 0.3;

// Some buildings are mapped again as a part of themselves, with a second roof at the same height.
function withoutRepeats(
    pieces: readonly Building[],
    standing: (piece: Building) => Building = (piece) => piece,
): readonly Building[] {
    const sized = pieces.map((piece) => {
        const corners = points(piece.outline);
        return {
            ...piece,
            real: standing(piece).height,
            size: ringArea(corners),
            box: bounds(corners.map(({ x, y }): Point => [x, y])),
        };
    });
    return pieces.filter((piece, i) => {
        const { size = 0, real = 0 } = sized[i] ?? {};
        if (piece.style) return true;
        return !sized.some((other, j) => {
            const larger = other.size > size || (other.size === size && j < i);
            const level =
                other.height === piece.height &&
                real - other.real < TALLER &&
                other.style !== 'canopy';
            const [x = 0, z = 0] = piece.outline;
            const { x: midX, z: midZ, halfWidth, halfDepth } = other.box;
            const near =
                Math.abs(x - midX) <= halfWidth + 0.2 && Math.abs(z - midZ) <= halfDepth + 0.2;
            return j !== i && larger && level && near && coverage(piece, [other]) > 0.85;
        });
    });
}

// Two roofs at one height flicker, so each building keeps its detailed pieces or its whole outline.
function withoutOverlaps(pieces: readonly Building[], groups: readonly Building[]) {
    const kept = groups.filter((group) => coverage(group, pieces) < 0.5);
    return [...pieces.filter((piece) => coverage(piece, kept) < 0.85), ...kept];
}

function findWater(elements: readonly OsmElement[], ways: readonly Way[]): ResortMap['water'] {
    const lakes = elements.flatMap(({ type, id, tags, members }) => {
        if (type !== 'relation' || tags?.natural !== 'water') return [];
        const drawn = (ring: readonly Point[]) =>
            NARROW_CANALS.has(id) ? fine(simplify(ring, 0.03)) : flat(simplify(ring, 0.12));
        const holes = rings(members, 'inner').map(drawn);
        return rings(members, 'outer')
            .filter(inResort)
            .map((ring) => ({ outline: drawn(ring), holes }));
    });
    const ponds = ways
        .filter(({ tags, closed }) => tags.natural === 'water' && closed)
        .map(({ id, points }) => ({
            outline: CUT_PONDS.get(id) ?? flat(simplify(points, 0.08)),
            holes: [],
        }));
    return [...lakes, ...ponds];
}

function greenKind({ landuse, leisure, natural }: Way['tags']): GreenKind | undefined {
    if (landuse === 'forest') return 'wood';
    if (natural === 'scrub' || natural === 'sand') return natural;
    return landuse === 'grass' || leisure === 'garden' ? 'grass' : undefined;
}

function findGreen(ways: readonly Way[]): ResortMap['green'] {
    return ways.flatMap((way) => {
        const kind = way.closed ? greenKind(way.tags) : undefined;
        const outline = kind && outlineOf(way, 0.09, 0.06);
        return outline ? [{ kind, outline }] : [];
    });
}

const whereItStands = (tree: Point): Point =>
    MOVED_TREES.find(({ from }) => Math.hypot(tree[0] - from[0], tree[1] - from[1]) < 0.1)?.to ??
    tree;

const isOpen = ([x, z]: Point): boolean =>
    WALLED_OFF.every(({ at, reach }) => Math.hypot(x - at[0], z - at[1]) > reach);

function findLines(
    ways: readonly Way[],
    kind: RegExp,
    tolerance: number,
    shortest: number,
): readonly Flat[] {
    return ways
        .filter(({ id, tags, closed }) => {
            const plaza = closed && tags.highway === 'pedestrian';
            if (BACKSTAGE_WAYS.has(id)) return false;
            const hidden = isPrivate(tags) && tags.highway !== 'service';
            return kind.test(tags.highway ?? '') && !plaza && !hidden;
        })
        .map(({ points }) => simplify(points, tolerance))
        .filter((line) => lineLength(line) > shortest)
        .map((line) => flat(line.filter(isOpen)))
        .filter((line) => line.length > 2);
}

// Behind the scenes, where guests never walk.
const isPrivate = ({ access, foot }: Way['tags']) =>
    (access === 'private' || access === 'no') && foot !== 'yes';

function crosses({ points: line }: Way, outline: Flat): boolean {
    const corners = points(outline);
    return line.some((to, i) => {
        const from = line[i - 1] ?? to;
        return Array.from({ length: 12 }, (_, j) => j / 11).some((t) =>
            contains(corners, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t),
        );
    });
}

// Some footbridges are mapped only as a line, so their decks are drawn along it.
function deckAlong(line: readonly Point[]): Flat {
    const side = (direction: number) =>
        line.map(([x, z], i): Point => {
            const [before, after] = [line[i - 1] ?? [x, z], line[i + 1] ?? [x, z]];
            const [dx, dz] = [after[0] - before[0], after[1] - before[1]];
            const reach = (direction * DECK_WIDTH) / 2 / (Math.hypot(dx, dz) || 1);
            return [x - dz * reach, z + dx * reach];
        });
    return flat([...side(1), ...side(-1).reverse()]);
}

function findLineBridges(
    ways: readonly Way[],
    water: ResortMap['water'],
    mapped: ResortMap['bridges'],
): ResortMap['bridges'] {
    const decks = mapped.map(({ outline }) => outline);
    return ways.flatMap((way) => {
        const { id, tags, closed } = way;
        const footbridge = tags.bridge === 'yes' && /footway|pedestrian/.test(tags.highway ?? '');
        const elsewhere = HIDDEN_WAYS.has(id) || RAISED_BRIDGES.has(id);
        if (closed || !footbridge || isPrivate(tags) || elsewhere) return [];
        if (!water.some(({ outline }) => crosses(way, outline))) return [];
        if (decks.some((deck) => crosses(way, deck))) return [];
        const kind = TIMBER_BRIDGES.has(id) ? ('timber' as const) : ('wood' as const);
        const outline = CUT_BRIDGES.get(id) ?? deckAlong(simplify(way.points, 0.05));
        return [{ kind, outline }];
    });
}

function findBridges(ways: readonly Way[]): ResortMap['bridges'] {
    const walks = ways.filter(
        ({ tags }) => /footway|pedestrian/.test(tags.highway ?? '') && !isPrivate(tags),
    );
    const rails = ways.filter(({ tags }) => tags.railway);
    return ways.flatMap((way): ResortMap['bridges'] => {
        const { id, tags, closed } = way;
        if (!closed || tags.man_made !== 'bridge' || tags.building) return [];
        const elsewhere = ROAD_BRIDGES.has(id) || RAISED_BRIDGES.has(id);
        const outline = elsewhere ? null : outlineOf(way, 0.04, 0.03);
        if (!outline || rails.some((rail) => crosses(rail, outline))) return [];
        if (!walks.some((walk) => walk !== way && crosses(walk, outline))) return [];
        if (TIMBER_BRIDGES.has(id)) return [{ kind: 'timber', outline }];
        const planks = tags.surface === 'wood' || PLANK_BRIDGES.has(id);
        const wooden = planks || bounds(way.points).z > 30;
        return [{ kind: wooden ? ('wood' as const) : ('stone' as const), outline }];
    });
}

function findTracks(ways: readonly Way[], wanted: (tags: Way['tags']) => boolean) {
    return stitch(ways.filter(({ tags }) => wanted(tags)).map(({ points }) => points)).toSorted(
        (a, b) => lineLength(b) - lineLength(a),
    );
}

const isOnBigThunder = (line: readonly Point[]) =>
    line.every(([x, z]) => x > -17 && x < -5 && z > -52 && z < -37);

const isOnMatterhorn = (line: readonly Point[]) =>
    line.every(([x, z]) => x > 7.5 && x < 14.6 && z > -48.5 && z < -40);

const isPeopleMover = ({ railway = '', name = '' }: Way['tags']) =>
    /^(abandoned|disused)$/.test(railway) && /PeopleMover/.test(name);

function placeRides(elements: readonly OsmElement[], places: RidePlaces): ResortMap['rides'] {
    const byId = new Map(elements.filter(({ type }) => type === 'way').map((way) => [way.id, way]));
    return Object.entries(places).map(([id, place]) => {
        if ('at' in place) return { id, x: place.at[0], z: place.at[1] };
        const points = byId.get(place.way)?.geometry?.filter(isPoint).map(project);
        if (!points?.length) throw new Error(`Ride ${id} uses map way ${place.way}, which is gone`);
        const { x, z } = bounds(points);
        return { id, x: round1(x), z: round1(z) };
    });
}

const findRocks = (ways: readonly Way[]): ResortMap['rocks'] =>
    ways
        .filter(
            ({ id, closed, tags }) =>
                closed && tags.natural === 'bare_rock' && !HIDDEN_WAYS.has(id),
        )
        .filter((way) => !isBuilding(way))
        .map((way) => outlineOf(way, 0.1, 0.06))
        .filter(isFlat);

export function buildMap(
    elements: readonly OsmElement[],
    places: RidePlaces,
    heights: Heights = {},
): Omit<ResortMap, 'grounds' | 'streets' | 'surroundings' | 'fences' | 'ground' | 'surveyedTrees'> {
    const ways = elements.flatMap(({ type, id, tags, geometry }): Way[] => {
        const points = type === 'way' ? (geometry ?? []).filter(isPoint).map(project) : [];
        if (!points.length || !inResort(points)) return [];
        const closed = points.length > 3 && touching(points[0], points.at(-1));
        return [{ id, tags: tags ?? {}, points, closed }];
    });
    const areas = (wanted: (way: Way) => boolean, tolerance: number, smallest: number) =>
        ways
            .filter((way) => way.closed && !isBuilding(way) && wanted(way))
            .map((way) => plainOutline(way, tolerance, smallest))
            .filter(isFlat);
    const trees = elements.flatMap(({ type, tags, lon, lat }): Point[] =>
        type === 'node' && !tags?.highway && lon !== undefined && lat !== undefined
            ? [project({ lon, lat })]
            : [],
    );
    const [railroad] = findTracks(ways, ({ railway }) => railway === 'narrow_gauge');
    if (!railroad) throw new Error('The map has no railroad');
    const water = findWater(elements, ways);
    const bridges = findBridges(ways);
    const known = measured(elements, ways, heights);
    return {
        version: 1,
        // Looked at again once measured, when more of them turn out to share a height
        buildings: withoutRepeats(
            withoutOverlaps(
                withoutRepeats(findBuildings(ways), known),
                findGroupedBuildings(elements, ways),
            ).map(known),
        ),
        props: findProps(ways),
        water,
        bridges: [...bridges, ...findLineBridges(ways, water, bridges)],
        paths: findLines(ways, /footway|pedestrian|path/, 0.15, 0.8),
        plazas: areas(
            ({ id, tags }) =>
                tags.highway === 'pedestrian' && !isPrivate(tags) && !BACKSTAGE_WAYS.has(id),
            0.09,
            0.3,
        ),
        roads: findLines(ways, /^service$/, 0.12, 1.5),
        parking: areas(({ tags }) => tags.amenity === 'parking', 0.15, 1),
        green: findGreen(ways),
        mesas: findMesas(ways),
        rocks: findRocks(ways),
        trees: flat(trees.filter((tree) => inResort([tree])).map(whereItStands)),
        railroad: flat(simplify(railroad, 0.05)),
        monorail: findTracks(ways, ({ railway }) => railway === 'monorail')
            .filter((line) => lineLength(line) > 8)
            .map((line) => flat(simplify(line, 0.05))),
        peoplemover: findTracks(ways, isPeopleMover)
            .filter((line) => lineLength(line) > 0.5)
            .map((line) => flat(simplify(line, 0.03))),
        // These two mountains' tracks run in and out of their rock, so they are drawn by hand.
        coasters: findTracks(
            ways.filter(({ points: line }) => !isOnBigThunder(line) && !isOnMatterhorn(line)),
            (tags) => tags.roller_coaster === 'track',
        )
            .filter((line) => lineLength(line) > 3)
            .map((line) => flat(simplify(line, 0.04))),
        landmarks: findLandmarks(ways),
        rides: placeRides(elements, places),
    };
}
