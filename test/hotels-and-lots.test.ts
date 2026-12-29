import { DoubleSide, Mesh, MeshBasicMaterial, Vector2, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { Flat } from '../page/map/types';
import { AREAS } from '../page/scene/areas';
import { buildingMesh } from '../page/scene/building-mesh';
import { planCrowd } from '../page/scene/crowd-plan';
import { landFootprints } from '../page/scene/land-footprints';
import { createUniforms } from '../page/scene/materials';
import { circle, segments } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { POOL_CANOPIES } from '../page/scene/pixel-pool';
import { plants } from '../page/scene/plants';
import { addParasol } from '../page/scene/pool-deck';
import { raisedAt } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { hotelPools } from '../page/scene/resort-grounds';
import { addResortWest } from '../page/scene/resort-west';
import { surroundingTrees } from '../page/scene/surrounding-spots';
import { TOLL_BOOTHS } from '../page/scene/toll-plazas';
import { toGeometry } from '../page/scene/triangle-list';
import { RESORT } from './map-fixture';
import { firstHit, insideAny, sceneryOf, strikes } from './sweep';

vi.mock(import('../page/scene/pool-deck'), async (original) => {
    const real = await original();
    return { ...real, addParasol: vi.fn(real.addParasol) };
});

const UP = new Vector3(0, 1, 0);
const pieces = createPieces({ windowed: true });
addResortWest(pieces);
const umbrellas = vi.mocked(addParasol).mock.calls.slice();
const models = pieces.build(createUniforms());
const mapped = (buildings: typeof RESORT.buildings, seed: number) =>
    new Mesh(
        toGeometry(
            buildingMesh({ ...RESORT, buildings, rocks: [], mesas: [] }, createRandom(seed)),
        ),
        new MeshBasicMaterial({ side: DoubleSide }),
    );
const scenery = sceneryOf(
    models,
    mapped(RESORT.buildings, 3),
    mapped(RESORT.surroundings.buildings, 41),
);
const name = (x: number, z: number) => `${x.toFixed(2)},${z.toFixed(2)}`;
const west = (x: number, z: number) => x < -46 || (x < -14 && z > -6 && z < 27.5);
// Where Disneyland Drive runs in its cutting, below the deck of the shopping street.
const belowStreet = (x: number, z: number) => x > -49 && x < -45 && Math.abs(z) < 3;
const under = (x: number, z: number, y = 0.06, reach = 3) =>
    firstHit(scenery, new Vector3(x, y, z), UP, reach);

describe('the hotels, the parking structures and their lots', () => {
    it.each([7, 1, 2])('have no tree inside or below anything built, in planting %i', (seed) => {
        const grown = [...plants(RESORT, createRandom(seed)), ...surroundingTrees(RESORT)].filter(
            ({ x, z }) => west(x, z),
        );
        expect(grown.length).toBeGreaterThan(1200);
        const covered = grown.filter(({ x, z }) => under(x, z));
        expect(covered.map(({ kind, x, z }) => `${kind} ${name(x, z)}`)).toEqual([]);
    });

    it('keep the canopies of the pool open below', () => {
        for (const { x, z, high } of POOL_CANOPIES) {
            const [mx, mz] = [x[0] * 0.3 + x[1] * 0.7, (z[0] + z[1]) / 2];
            const roof = under(mx, mz, 1.08, 1)?.y ?? 0;
            expect(Math.abs(roof - 0.97 - high)).toBeLessThan(0.02);
        }
    });

    it('have a booth in every toll lane, and only sky over the lanes between', () => {
        const top = (x: number, z: number) =>
            firstHit(scenery, new Vector3(x, 9, z), new Vector3(0, -1, 0), 9)?.y ?? 0;
        for (const { x, z } of TOLL_BOOTHS) {
            expect(top(x, z)).toBeGreaterThan(0.25);
            expect(top(x + 0.27, z)).toBeLessThan(0.1);
        }
    });

    it('open their umbrellas under the sky, on dry land', () => {
        const spots = umbrellas
            .filter(([, x]) => x < -14)
            .map(([, x, z, , base = 0]) => ({ x, z, base }));
        expect(spots.length).toBeGreaterThan(100);
        const wet = insideAny(hotelPools(RESORT) as readonly Flat[]);
        // The pole, and points round the edge of the cloth
        const parts = [
            [0, 0],
            ...circle(0, 0, 0.13).flatMap((x, i, all) => (i % 2 ? [] : [[x, all[i + 1] ?? 0]])),
        ];
        const wrong = spots.filter(
            ({ x, z, base }) =>
                parts.some(([across = 0, out = 0]) => under(x + across, z + out, base + 0.3, 8)) ||
                (base === 0 && wet(x, z)),
        );
        expect(wrong.map(({ x, z }) => name(x, z))).toEqual([]);
    });

    it.each([13, 1, 2, 3])('let guests walk through nothing that is drawn, in crowd %i', (seed) => {
        const legs = planCrowd(RESORT, seed, 3500).stops.flatMap((stops) =>
            stops.slice(1).flatMap(({ spot: to }, i) => {
                const { spot: from, under: below } = stops[i] ?? { spot: to, under: false };
                return west(...from) || west(...to) ? [{ from, to, below }] : [];
            }),
        );
        expect(legs.length).toBeGreaterThan(1000);
        const caught = legs.flatMap(({ from, to, below }) => {
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            if (ahead.length() < 0.01) return [];
            const body = new Vector3(0.03, 0.13, 0.03);
            const count = Math.ceil(ahead.length() / 0.05);
            return Array.from({ length: count + 1 }, (_, i) => {
                const at = new Vector3(from[0], 0, from[1]).addScaledVector(ahead, i / count);
                return at.setY((below ? 0 : raisedAt(at.x, at.z)) + 0.12);
            })
                .filter((at) => strikes(scenery, at, ahead, body))
                .map(({ x, z }) => name(x, z));
        });
        expect([...new Set(caught)]).toEqual([]);
    });

    it.each([
        ['the canopy of the Pixar Place Hotel', -48.85, 32.64],
        ['the canopy of the lobby', -74.1, -2.15],
        ['the eastern edge of the parking structure', -49.37, -66.87],
        ['the shade over the security gates', -57.11, -52.55],
    ])('keep guests out of the posts below %s', (_, x, z) => {
        const post = new Vector3(0.12, 0.05, 0.12);
        expect(strikes(scenery, new Vector3(x, 0.2, z), new Vector3(0, 0, 1), post)).toBe(true);
        expect(insideAny(landFootprints(RESORT))(x, z)).toBe(true);
    });

    it('leave the ground between the halls and the garage open', () => {
        const shut = insideAny(landFootprints(RESORT));
        expect([-82.5, -81, -79.5, -78.5].filter((x) => shut(x, 3.4))).toEqual([]);
    });

    it('carry their names just above their roofs', () => {
        const hotels = AREAS.filter(({ name: title }) => title.endsWith('Hotel'));
        expect(hotels).toHaveLength(3);
        for (const { name: title, at } of hotels) {
            const [x, y, z] = at;
            const steps = Array.from({ length: 33 }, (_, i) => i / 2 - 8);
            const roofs = steps.flatMap((across) =>
                steps.map((out) => {
                    const above = new Vector3(x + across, 12, z + out);
                    return firstHit(scenery, above, new Vector3(0, -1, 0), 12)?.y ?? 0;
                }),
            );
            const highest = Math.max(...roofs);
            expect(highest, title).toBeLessThan(y - 0.3);
            expect(highest, title).toBeGreaterThan(y - 2.5);
        }
    });

    it('leave every lane of the streets beside them open', () => {
        const lanes = RESORT.streets.flatMap(({ line, lanes: count }) =>
            segments(line).flatMap(([a, b]) => {
                const long = a.distanceTo(b) || 1;
                const across = b
                    .clone()
                    .sub(a)
                    .rotateAround(new Vector2(), Math.PI / 2);
                return Array.from({ length: Math.ceil(long / 0.2) }, (_, i) => (i * 0.2) / long)
                    .flatMap((share) =>
                        [-0.4, -0.2, 0, 0.2, 0.4].map((side) =>
                            a
                                .clone()
                                .lerp(b, share)
                                .addScaledVector(across, (side * count * 0.35) / long),
                        ),
                    )
                    .filter(({ x, y }) => west(x, y) && !belowStreet(x, y));
            }),
        );
        expect(lanes.length).toBeGreaterThan(5000);
        const blocked = lanes.filter(({ x, y }) => under(x, y, 0.06, 0.3));
        expect([...new Set(blocked.map(({ x, y }) => name(x, y)))]).toEqual([]);
    });
});
