import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { packMap } from '../page/map/packed-map';
import type { FenceKind } from '../page/map/types';
import { ROUTES } from '../page/scene/boat-routes';
import { BUS_ROUTES } from '../page/scene/bus-routes';
import { points } from '../page/scene/outline';
import { PROGRAMMES } from '../page/scene/parade-route';
import { outsideUnderpass } from '../page/scene/underpass';
import { RIDES } from '../shared/rides';
import { buildFences } from './build-fences';
import { buildGrounds, GROUNDS_QUERY } from './build-grounds';
import { buildMap, type OsmElement } from './build-map';
import { buildStreets, clearOf } from './build-streets';
import { buildSurroundings } from './build-surroundings';
import { EXTRA_FENCES, EXTRA_PROPS } from './building-looks';
import { project } from './map-geometry';
import { RIDE_PLACES } from './ride-places';
import survey from './survey.json';

const DOWNLOAD = 'samples/osm.json';
const BOX = '33.8015,-117.9305,33.8185,-117.9120';
const QUERY = `[out:json][timeout:60];(${[
    'way[building]',
    'way["building:part"]',
    'relation[building][type=multipolygon]',
    'way[natural~"water|scrub|sand|bare_rock"]',
    'relation[natural=water]',
    'way[highway~"footway|pedestrian|service|path|busway|steps|residential|unclassified"]',
    'way[railway]',
    'way[man_made=bridge]',
    'way[public_transport=platform]',
    'way[roller_coaster]',
    'way[attraction]',
    'way[landuse~"forest|grass"]',
    'way[leisure~"garden|swimming_pool|water_slide"]',
    'way[amenity=parking]',
    'node[natural=tree]',
    'node[highway~"crossing|traffic_signals"]',
]
    .map((kind) => `${kind}(${BOX});`)
    .join('')});out geom;`;
// What parts the guests' side of the parks from the backstage.
const BARRIERS_DOWNLOAD = 'samples/barriers.json';
const BARRIERS_QUERY = `[out:json][timeout:60];way[barrier~"^(wall|fence|retaining_wall|hedge)$"](${BOX});out geom;`;
const STREETS_DOWNLOAD = 'samples/streets.json';
// Wider than the resort, so cars drive in from beyond the haze.
const STREETS_QUERY =
    '[out:json][timeout:60];way[highway~"^(motorway|trunk|primary|secondary|tertiary)$"]' +
    '(33.7985,-117.9310,33.8200,-117.9080);out tags geom;';
const GROUNDS_DOWNLOAD = 'samples/grounds.json';
const DISNEYLAND_RESORT = 'bfc89fd6-314d-44b4-b89e-df1a89cf991e';

async function getJson(url: string, init: RequestInit = {}): Promise<unknown> {
    const headers = { 'User-Agent': 'resort-map-builder' };
    const response = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(90_000) });
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return response.json();
}

async function download(query: string, file: string): Promise<void> {
    const data = await getJson('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: new URLSearchParams({ data: query }),
    });
    await mkdir('samples', { recursive: true });
    await writeFile(file, JSON.stringify(data));
}

interface FeedPlace {
    readonly id: string;
    readonly location?: { readonly latitude: number; readonly longitude: number };
}

// The feed's own coordinates may not be republished, so they are only compared here and never saved.
async function compare(rides: ReturnType<typeof buildMap>['rides']): Promise<void> {
    const url = `https://api.themeparks.wiki/v1/entity/${DISNEYLAND_RESORT}/children`;
    const { children } = (await getJson(url)) as { readonly children: readonly FeedPlace[] };
    const places = new Map(children.map((child) => [child.id, child.location]));
    for (const { id, x, z } of rides) {
        const place = places.get(id);
        if (!place) continue;
        const [feedX, feedZ] = project({ lon: place.longitude, lat: place.latitude });
        const metres = Math.round(Math.hypot(feedX - x, feedZ - z) * 10);
        const name = RIDES.find((ride) => ride.id === id)?.name ?? id;
        if (metres > 40) process.stdout.write(`${name}: ${metres} m from the feed's position\n`);
    }
}

async function read(file: string): Promise<readonly OsmElement[]> {
    const { elements } = JSON.parse(await readFile(file, 'utf8')) as {
        readonly elements: readonly OsmElement[];
    };
    return elements;
}

if (process.argv.includes('--fetch')) {
    await download(QUERY, DOWNLOAD);
    await download(BARRIERS_QUERY, BARRIERS_DOWNLOAD);
}
if (process.argv.some((flag) => flag === '--fetch' || flag === '--fetch-grounds')) {
    await download(GROUNDS_QUERY, GROUNDS_DOWNLOAD);
}
if (process.argv.some((flag) => flag === '--fetch' || flag === '--fetch-streets')) {
    await download(STREETS_QUERY, STREETS_DOWNLOAD);
}
const elements = await read(DOWNLOAD);
const mapped = buildMap(elements, RIDE_PLACES, survey.heights);
const streets = buildStreets(await read(STREETS_DOWNLOAD));
const trees = clearOf(streets, mapped.trees);
const surveyedTrees = clearOf(streets, survey.trees);
const surroundings = buildSurroundings(elements, streets, survey.heights);
const props = [...mapped.props, ...EXTRA_PROPS];
const parades = PROGRAMMES.map(({ curve }) =>
    curve.getSpacedPoints(400).flatMap(({ x, z }) => [x, z]),
);
// Only where the water is low, because the rapids also run high over the mountain's walls.
const rivers = Object.values(ROUTES).flatMap(({ line }) =>
    [...line, ...line.slice(0, 1)].slice(1).flatMap(([x, z, water = 0], i) => {
        const [fromX, fromZ, fromWater = 0] = line[i] ?? [x, z];
        return Math.max(water, fromWater) < 0.2 ? [[fromX, fromZ, x, z]] : [];
    }),
);
const fences = buildFences(
    await read(BARRIERS_DOWNLOAD),
    survey.barriers as Readonly<Record<string, FenceKind>>,
    {
        ...mapped,
        tramway: surroundings.tramway,
        routes: [...parades, ...BUS_ROUTES.map(({ off }) => off.flat()), ...rivers],
        // The road under Downtown Disney passes beneath whatever stands on its bridge
        streets: streets.flatMap(({ lanes, line }) =>
            outsideUnderpass(points(line)).map((part) => ({
                lanes,
                line: part.flatMap(({ x, y }) => [x, y]),
            })),
        ),
        outerRoads: surroundings.roads,
        outerPaths: surroundings.paths,
    },
    EXTRA_FENCES,
);
const map = {
    ...mapped,
    streets,
    trees,
    props,
    surroundings,
    fences,
    ground: survey.ground,
    surveyedTrees,
    grounds: buildGrounds(await read(GROUNDS_DOWNLOAD)),
};
await writeFile('page/map/resort.json', `${packMap(map)}\n`);
process.stdout.write(
    `${map.buildings.length} buildings, ${(map.trees.length + surveyedTrees.length) / 2} trees\n`,
);
if (process.argv.includes('--check')) await compare(map.rides);
