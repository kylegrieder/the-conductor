import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { RIDES } from '../shared/rides';
import { buildMap, type OsmElement } from './build-map';
import { EXTRA_PROPS } from './building-looks';
import { project } from './map-geometry';

import { RIDE_PLACES } from './ride-places';

const DOWNLOAD = 'samples/osm.json';
const BOX = '33.8035,-117.9248,33.8163,-117.9143';
const QUERY = `[out:json][timeout:60];(${[
    'way[building]',
    'way["building:part"]',
    'relation[building][type=multipolygon]',
    'way[natural~"water|scrub|sand|bare_rock"]',
    'relation[natural=water]',
    'way[highway~"footway|pedestrian|service|path"]',
    'way[railway]',
    'way[roller_coaster]',
    'way[attraction]',
    'way[landuse~"forest|grass"]',
    'way[leisure=garden]',
    'way[amenity=parking]',
    'node[natural=tree]',
]
    .map((kind) => `${kind}(${BOX});`)
    .join('')});out geom;`;
const DISNEYLAND_RESORT = 'bfc89fd6-314d-44b4-b89e-df1a89cf991e';

async function getJson(url: string, init: RequestInit = {}): Promise<unknown> {
    const headers = { 'User-Agent': 'resort-map-builder' };
    const response = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(90_000) });
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    return response.json();
}

async function download(): Promise<void> {
    const data = await getJson('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: new URLSearchParams({ data: QUERY }),
    });
    await mkdir('samples', { recursive: true });
    await writeFile(DOWNLOAD, JSON.stringify(data));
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

if (process.argv.includes('--fetch')) await download();
const { elements } = JSON.parse(await readFile(DOWNLOAD, 'utf8')) as {
    readonly elements: readonly OsmElement[];
};
const mapped = buildMap(elements, RIDE_PLACES);
const map = { ...mapped, props: [...mapped.props, ...EXTRA_PROPS] };
await writeFile('page/map/resort.json', `${JSON.stringify(map)}\n`);
process.stdout.write(`${map.buildings.length} buildings, ${map.trees.length / 2} trees\n`);
if (process.argv.includes('--check')) await compare(map.rides);
