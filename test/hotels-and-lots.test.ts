import { DoubleSide, Mesh, MeshBasicMaterial, Vector2, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { Flat } from '../page/map/types';
import { buildingMesh } from '../page/scene/building-mesh';
import { walkers } from '../page/scene/crowd-plan';
import { createUniforms } from '../page/scene/materials';
import { segments } from '../page/scene/outline';
import { createPieces } from '../page/scene/pieces';
import { plants } from '../page/scene/plants';
import { addParasol } from '../page/scene/pool-deck';
import { createRandom } from '../page/scene/random';
import { hotelPools } from '../page/scene/resort-grounds';
import { addResortWest } from '../page/scene/resort-west';
import { surroundingTrees } from '../page/scene/surrounding-spots';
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

    it('open their umbrellas under the sky, on dry land', () => {
        const spots = umbrellas
            .filter(([, x]) => x < -14)
            .map(([, x, z, , base = 0]) => ({ x, z, base }));
        expect(spots.length).toBeGreaterThan(100);
        const wet = insideAny(hotelPools(RESORT) as readonly Flat[]);
        const wrong = spots.filter(
            ({ x, z, base }) => under(x, z, base + 0.3) || (base === 0 && wet(x, z)),
        );
        expect(wrong.map(({ x, z }) => name(x, z))).toEqual([]);
    });

    it.each([13, 1, 2, 3])('let guests walk through nothing that is drawn, in crowd %i', (seed) => {
        const people = walkers(RESORT, createRandom(seed), 3500).filter(({ from: [x, z] }) =>
            west(x, z),
        );
        expect(people.length).toBeGreaterThan(300);
        const caught = people.flatMap(({ from, to }) => {
            const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
            if (ahead.length() < 0.01) return [];
            const body = new Vector3(0.03, 0.13, 0.03);
            const count = Math.ceil(ahead.length() / 0.05);
            return Array.from({ length: count + 1 }, (_, i) =>
                new Vector3(from[0], 0.12, from[1]).addScaledVector(ahead, i / count),
            )
                .filter((at) => strikes(scenery, at, ahead, body))
                .map(({ x, z }) => name(x, z));
        });
        expect([...new Set(caught)]).toEqual([]);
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
