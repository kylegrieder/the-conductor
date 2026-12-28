import { describe, expect, it } from 'vitest';

import { buildMap, type OsmElement } from '../tools/build-map';

const LON = -117.919;
const LAT = 33.8091;

// Offsets are in map units, so a test can say where a corner should land.
const at = (x: number, z: number) => ({ lon: LON + x / 9249, lat: LAT - z / 11095 });
const square = (x: number, z: number, size: number) => [
    at(x, z),
    at(x + size, z),
    at(x + size, z + size),
    at(x, z + size),
    at(x, z),
];
const way = (
    id: number,
    tags: Record<string, string>,
    geometry: ReturnType<typeof at>[],
): OsmElement => ({ type: 'way', id, tags, geometry });

const landmarks = [
    'Matterhorn Bobsleds',
    'Sleeping Beauty Castle',
    'Space Mountain',
    'Grizzly Peak',
    "Willy's Butte",
].map((name, i) => way(900 + i, { building: 'yes', name }, square(-40 + i * 5, -60, 3)));
const railroad = way(990, { railway: 'narrow_gauge' }, [at(-30, -70), at(0, -72), at(10, -70)]);
const base = [...landmarks, railroad];

describe('buildMap', () => {
    it('turns a building way into a closed outline in map units', () => {
        const map = buildMap(
            [...base, way(1, { building: 'yes', height: '20' }, square(0, 0, 4))],
            {},
        );
        expect(map.buildings).toEqual([{ height: 2, outline: [0, 0, 4, 0, 4, 4, 0, 4] }]);
    });

    it('keeps a part of a building that was measured well above the rest of it', () => {
        const ways = [
            way(1, { building: 'yes' }, square(0, 0, 10)),
            way(2, { building: 'yes' }, square(1, 1, 8)),
        ];
        const heights = (tower: number) =>
            buildMap([...base, ...ways], {}, { 1: 10, 2: tower }).buildings.map(
                ({ height }) => height,
            );
        expect(heights(20)).toEqual([1, 2]);
        expect(heights(11)).toEqual([1]);
    });

    it('gives a building the height that was measured from the air, over a guess', () => {
        const hall = way(7, { building: 'yes' }, square(0, 0, 4));
        const { buildings } = buildMap([...base, hall], {}, { 7: 14.6 });
        expect(buildings.map(({ height }) => height)).toEqual([1.5]);
    });

    it('makes a known ship a model instead of a building, on whatever it stands on', () => {
        const hangar = way(1, { building: 'yes', height: '10' }, square(-2, -2, 9));
        const falcon = way(1329137052, { building: 'yes' }, square(0, 0, 2));
        const { buildings, props } = buildMap([...base, hangar, falcon], {});
        expect(buildings).toHaveLength(1);
        expect(props).toEqual([{ kind: 'falcon', x: 1, z: 1, turn: 0.72, base: 1 }]);
    });

    it('drops the mapped parts of a ship along with the ship', () => {
        const boat = way(108426829, { building: 'yes' }, square(0, 0, 2));
        const cabin = way(1, { 'building:part': 'yes', layer: '2' }, square(0.5, 0.5, 1));
        const { buildings, props } = buildMap([...base, boat, cabin], {});
        expect(buildings).toEqual([]);
        expect(props.map((prop) => prop.base)).toEqual([0]);
    });

    it.each([
        [{ building: 'roof' }, 'canopy'],
        [{ building: 'yes', man_made: 'bridge' }, 'canopy'],
        [{ building: 'yes', man_made: 'tower' }, 'plain'],
        [{ building: 'yes', natural: 'bare_rock' }, 'stone'],
        [{ building: 'yes' }, undefined],
    ])('draws %o as %s', (tags, style) => {
        const { buildings } = buildMap([...base, way(1, tags, square(0, 0, 2))], {});
        expect(buildings.map((building) => building.style)).toEqual([style]);
    });

    it('keeps a building mapped as a group of outlines, courtyard and all', () => {
        const hotel: OsmElement = {
            type: 'relation',
            id: 3,
            tags: { type: 'multipolygon', building: 'hotel', height: '17' },
            members: [
                { role: 'outer', ref: 31, geometry: square(0, 0, 10) },
                { role: 'outer', ref: 32, geometry: square(20, 0, 4) },
                { role: 'inner', ref: 33, geometry: square(3, 3, 2) },
            ],
        };
        const { buildings } = buildMap([...base, hotel], {});
        expect(buildings).toEqual([
            {
                height: 1.7,
                outline: [0, 0, 10, 0, 10, 10, 0, 10],
                holes: [[3, 3, 5, 3, 5, 5, 3, 5]],
            },
            { height: 1.7, outline: [20, 0, 24, 0, 24, 4, 20, 4] },
        ]);
    });

    it('does not draw a building twice when its outline also belongs to a group', () => {
        const outline = square(0, 0, 10);
        const group: OsmElement = {
            type: 'relation',
            id: 4,
            tags: { type: 'multipolygon', building: 'yes' },
            members: [{ role: 'outer', ref: 41, geometry: outline }],
        };
        const { buildings } = buildMap([...base, way(41, { building: 'yes' }, outline), group], {});
        expect(buildings).toHaveLength(1);
    });

    const group = (id: number, size: number): OsmElement => ({
        type: 'relation',
        id,
        tags: { type: 'multipolygon', building: 'yes', height: '10' },
        members: [{ role: 'outer', ref: id * 10, geometry: square(0, 0, size) }],
    });
    const part = (id: number, x: number, size: number) =>
        way(id, { 'building:part': 'yes', height: '6' }, square(x, 0, size));

    it('drops a small piece hidden inside a grouped building', () => {
        const { buildings } = buildMap([...base, part(51, 1, 2), group(5, 10)], {});
        expect(buildings).toEqual([{ height: 1, outline: [0, 0, 10, 0, 10, 10, 0, 10] }]);
    });

    it('prefers the detailed pieces when they already fill a grouped building', () => {
        const pieces = [part(51, 0, 4), part(52, 4, 4)];
        const wide: OsmElement = {
            ...group(5, 8),
            members: [
                {
                    role: 'outer',
                    ref: 50,
                    geometry: [at(0, 0), at(8, 0), at(8, 4), at(0, 4), at(0, 0)],
                },
            ],
        };
        expect(buildMap([...base, ...pieces, wide], {}).buildings).toHaveLength(2);
    });

    it('keeps a lake island as a hole', () => {
        const lake: OsmElement = {
            type: 'relation',
            id: 2,
            tags: { natural: 'water' },
            members: [
                { role: 'outer', geometry: square(0, 0, 10) },
                { role: 'inner', geometry: square(3, 3, 2) },
            ],
        };
        expect(buildMap([...base, lake], {}).water[0]?.holes).toHaveLength(1);
    });

    it('joins coaster pieces that share an end', () => {
        const track = { roller_coaster: 'track' };
        const map = buildMap(
            [...base, way(3, track, [at(0, 0), at(5, 1)]), way(4, track, [at(9, 0), at(5, 1)])],
            {},
        );
        expect(map.coasters).toEqual([[0, 0, 5, 1, 9, 0]]);
    });

    it('places a ride at the centre of its map feature', () => {
        const map = buildMap([...base, way(5, { attraction: 'carousel' }, square(2, 4, 6))], {
            ride: { way: 5 },
        });
        expect(map.rides).toEqual([{ id: 'ride', x: 5, z: 7 }]);
    });

    it('accepts a hand-placed ride', () => {
        const map = buildMap(base, { ride: { at: [-3.5, 8] } });
        expect(map.rides).toEqual([{ id: 'ride', x: -3.5, z: 8 }]);
    });

    it('fails, naming the ride, when its map feature no longer exists', () => {
        expect(() => buildMap(base, { 'some-ride': { way: 77 } })).toThrow('some-ride');
    });

    it('fails when a landmark is missing', () => {
        expect(() => buildMap(base.slice(1), {})).toThrow('matterhorn');
    });
});
