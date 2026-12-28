import { describe, expect, it } from 'vitest';

import hosting from '../firebase.json';
import { unpackMap } from '../page/map/packed-map';
import resort from '../page/map/resort.json';
import { cameraAt } from '../page/mini/camera';
import { createMovers, loopOf } from '../page/mini/movers';
import { packPark, unpackPark, type MiniPark } from '../page/mini/packed-park';
import packed from '../page/mini/park.json';
import { cubeQuads, parkQuads } from '../page/mini/quads';
import { miniPark } from '../tools/mini-park';

const park = unpackPark(packed);

describe('the tiny park', () => {
    it('matches the map, or needs `npm run mini`', () => {
        const fresh = packPark(miniPark(unpackMap(resort)));
        expect(JSON.stringify(packed)).toBe(JSON.stringify(fresh));
    });

    it('keeps the landmarks that make it recognizable', () => {
        for (const kind of ['castle', 'spire', 'snow', 'white', 'redrock', 'water'] as const) {
            expect(park.kinds.filter((its) => its === kind).length, kind).toBeGreaterThan(5);
        }
    });

    it('draws only the faces that can be seen', () => {
        const two = { ...park, columns: 2, rows: 1, kinds: ['grass', 'cream'] } as MiniPark;
        // Two tops, the three outer sides of each, and the wall that stands above the grass.
        expect(parkQuads({ ...two, heights: [1, 4] }).count).toBe(9);
        expect(parkQuads({ ...two, heights: [1, 1] }).count).toBe(8);
    });

    it('runs its trains at an even pace, and never off the edge of the land', () => {
        const square = loopOf([0, 0, 10, 0, 10, 10, 0, 10]);
        expect(square.length).toBe(40);
        expect(square.at(15)).toEqual([10, 5]);
        expect(square.at(-5)).toEqual([0, 5]);
        const moversAt = createMovers(park);
        for (let seconds = 0; seconds < 200; seconds += 7) {
            const cubes = moversAt(seconds);
            expect(cubeQuads(cubes).count).toBeLessThanOrEqual(400);
            for (const { at } of cubes.filter(({ size }) => size < 1.2)) {
                const cell = Math.floor(at[2]) * park.columns + Math.floor(at[0]);
                expect(park.kinds[cell]).not.toBe('nothing');
            }
        }
    });

    it('keeps the middle of the park in the middle of the picture', () => {
        const matrix = cameraAt(park, 1.6, 30);
        const [x, z] = [park.columns / 2, park.rows / 2];
        const across = (row: number) =>
            (matrix[row] ?? 0) * x + (matrix[8 + row] ?? 0) * z + (matrix[12 + row] ?? 0);
        expect(across(0) / across(3)).toBeCloseTo(0);
        expect(across(1) / across(3)).toBeCloseTo(0);
    });
});

describe('who may embed the site', () => {
    const policyOf = (source: string) =>
        hosting.hosting.headers
            .filter((rule) => rule.source === source)
            .flatMap(({ headers }) => headers)
            .find(({ key }) => key === 'Content-Security-Policy')?.value;

    it('is kyleg.net for the tiny park, and nobody for the rest', () => {
        expect(policyOf('/mini/**')).toContain(
            'frame-ancestors https://kyleg.net https://www.kyleg.net;',
        );
        expect(policyOf('!/mini/**')).toContain("frame-ancestors 'none'");
        // Two rules that both matched a page would leave it to chance which policy it gets.
        expect(policyOf('**')).toBeUndefined();
    });
});
