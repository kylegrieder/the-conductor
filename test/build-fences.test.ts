import { describe, expect, it } from 'vitest';

import type { OsmElement } from '../tools/build-map';
import { buildFences } from '../tools/build-fences';

const at = (x: number, z: number) => ({ lon: -117.919 + x / 9249, lat: 33.8091 - z / 11095 });
const wall = (id: number, ...corners: (readonly [number, number])[]): OsmElement => ({
    type: 'way',
    id,
    tags: { barrier: 'wall' },
    geometry: corners.map(([x, z]) => at(x, z)),
});
const NOTHING = {
    paths: [],
    plazas: [],
    roads: [],
    buildings: [],
    railroad: [],
    tramway: [],
    routes: [],
    streets: [],
    outerRoads: [],
    outerPaths: [],
};

describe('buildFences', () => {
    it('keeps only the barriers that the survey chose', () => {
        const barriers = [wall(1, [0, 0], [4, 0]), wall(2, [0, 2], [4, 2])];
        expect(buildFences(barriers, { 1: 'wall' }, NOTHING)).toEqual([
            { kind: 'wall', line: [0, 0, 4, 0] },
        ]);
    });

    it('leaves a gap where guests walk through', () => {
        const map = { ...NOTHING, paths: [[2, -3, 2, 3]] };
        const fences = buildFences([wall(1, [0, 0], [4, 0])], { 1: 'wall' }, map);
        expect(fences).toHaveLength(2);
        const [west, east] = fences.map(({ line }) => line);
        expect(west?.[2]).toBeLessThan(1.75);
        expect(east?.[0]).toBeGreaterThan(2.25);
    });

    it('does not run through a building', () => {
        const building = { outline: [1, -1, 3, -1, 3, 1, 1, 1] };
        const ways = { ...NOTHING, buildings: [building] };
        const fences = buildFences([wall(1, [0, 0], [4, 0])], { 1: 'wall' }, ways);
        const reaches = fences.map(({ line }) => [line[0], line[2]].map((x) => Math.round(x ?? 9)));
        expect(reaches).toEqual([
            [0, 1],
            [3, 4],
        ]);
    });

    it('drops the scraps that are left between gaps', () => {
        const map = {
            ...NOTHING,
            paths: [
                [1, -3, 1, 3],
                [1.8, -3, 1.8, 3],
            ],
        };
        const fences = buildFences([wall(1, [0, 0], [4, 0])], { 1: 'wall' }, map);
        expect(fences).toHaveLength(2);
    });
});
