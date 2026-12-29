import { DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { buildingMesh } from '../page/scene/building-mesh';
import { addStation, stationFootprints, stationRoofs } from '../page/scene/coaster-station';
import { dryLand } from '../page/scene/dry-land';
import { bodiesOf } from '../page/scene/ground';
import { contains, points, ringCentre } from '../page/scene/outline';
import { METRE } from '../page/scene/levels';
import { createUniforms } from '../page/scene/materials';
import { plants } from '../page/scene/plants';
import { TUBES, tubeSpan } from '../page/scene/incredicoaster';
import { pierCoasters, upright } from '../page/scene/pier-coaster';
import { addPierDecks } from '../page/scene/pier-decks';
import { addLamplightLounge } from '../page/scene/lamplight-lounge';
import { addPierCanopy } from '../page/scene/pier-canopy';
import { addPierGateway } from '../page/scene/pier-gateway';
import { addPierMidway } from '../page/scene/pier-midway';
import { createPieces } from '../page/scene/pieces';
import { createRandom } from '../page/scene/random';
import { toGeometry } from '../page/scene/triangle-list';
import { createWater } from '../page/scene/water';
import { createWaterfront } from '../page/scene/waterfront-lands';
import { lagoonBeds } from '../page/scene/waterfront-paving';
import { parasolPoles, parasolRoofs } from '../page/scene/waterfront-parasols';
import { audience } from '../page/scene/world-of-color-show';
import { bigCrowd } from './big-crowd';
import { RESORT } from './map-fixture';
import { firstHit, insideAny, sceneryOf, strikes } from './sweep';

const land = sceneryOf(createWaterfront(RESORT, createUniforms()));
const roofAt = (x: number, z: number) =>
    (firstHit(land, new Vector3(x, 20, z), new Vector3(0, -1, 0), 20)?.y ?? 0) / METRE;

describe('the roofs of the waterfront', () => {
    it.each([
        ["the Mermaid's hall", -20.6, 31.2, 7.6],
        ["the Mermaid's higher hall", -24.6, 30.8, 9.6],
        ["the Mermaid's barrel roof", -22.42, 32.5, 11.8],
        ["the bakery's halls", -8.54, 34.08, 9.7],
        ["the cannery's hall", -12.66, 40.02, 4.8],
        ["the Trattoria's ridge", -9.3, 28.6, 9.2],
        ["the pizza hall's crossed ridges", -40.4, 37.15, 10.3],
        ['its salmon pavilions', -39.45, 36.15, 8],
        ['its tall pavilions', -39.92, 38.46, 13.2],
        ['the green arcade', -36.75, 33.55, 4.4],
        ['the green arcade further south', -37.9, 37.2, 4.4],
        ["the blue shade round Jessie's carousel", -19.18, 50.6, 3.7],
    ])('stand as high as surveyed over %s', (_, x, z, metres) => {
        expect(Math.abs(roofAt(x, z) - metres)).toBeLessThan(0.6);
    });
});

describe('Paradise Bay', () => {
    const water = createWater(bodiesOf(RESORT), createUniforms()).geometry;
    const [position, tint] = [water.getAttribute('position'), water.getAttribute('tint')];
    // The tints of the triangles that cover a point of the water.
    const tintsAt = (x: number, z: number) => {
        const corners = water.index?.array ?? [];
        const side = (a: number, b: number) =>
            Math.sign(
                (position.getX(b) - position.getX(a)) * (z - position.getZ(a)) -
                    (position.getZ(b) - position.getZ(a)) * (x - position.getX(a)),
            );
        return Array.from({ length: corners.length / 3 }, (__, i) => i * 3).flatMap((i) => {
            const [a = 0, b = 0, c = 0] = [corners[i], corners[i + 1], corners[i + 2]];
            const sides = new Set([side(a, b), side(b, c), side(c, a)]);
            return sides.size === 1 ? [[tint.getX(a), tint.getY(a), tint.getZ(a)]] : [];
        });
    };

    it('is a dark grey-green', () => {
        const [[r = 1, g = 1, b = 1] = []] = tintsAt(-19.5, 39.5);
        expect(Math.max(r, g, b)).toBeLessThan(0.06);
        expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(0.02);
    });

    it("shows the show's platform as one field of its own", () => {
        const field = tintsAt(-25.9, 41.1);
        expect(field).toHaveLength(1);
        expect(field).not.toEqual(tintsAt(-19.5, 39.5));
    });
});

describe('the trees of the west', () => {
    const trees = plants(RESORT, createRandom(7)).filter(({ kind }) => kind !== 'shrub');
    const within = (west: number, east: number, north: number, south: number) =>
        trees.filter(({ x, z }) => x > west && x < east && z > north && z < south);

    it('cover Grizzly Peak and Redwood Creek like a forest', () => {
        expect(within(-21.6, -5, 13.4, 27).length).toBeGreaterThan(210);
        expect(within(-27.4, -21.6, 20.4, 28).length).toBeGreaterThan(33);
    });

    it('are hardly ever palms behind Paradise Gardens', () => {
        const palms = within(-45, -26, 24.4, 40).filter(({ kind }) => kind === 'palm');
        expect(palms.length).toBeLessThan(8);
    });

    it('are hardly ever palms round Grizzly Peak', () => {
        const palms = within(-26, -9, 13, 27).filter(({ kind }) => kind === 'palm');
        expect(palms.length).toBeLessThan(4);
    });
});

describe('the trees of the mall', () => {
    it("stand in a grove east of the boat ride's canal", () => {
        const grove = plants(RESORT, createRandom(7)).filter(
            ({ kind, x, z, size }) =>
                kind === 'round' && size > 0.4 && x > 13.5 && x < 18 && z > -61.5 && z < -58.4,
        );
        expect(grove.length).toBeGreaterThan(15);
    });
});

describe("the Incredicoaster's station", () => {
    it('stands every post under its roof, and lets it reach the roof', () => {
        const pieces = createPieces();
        addStation(pieces);
        const station = sceneryOf(pieces.build(createUniforms()));
        const roofs = insideAny(stationRoofs());
        const gaps = stationFootprints().map((post) => {
            const { x, y: z } = ringCentre(points(post));
            const roof = firstHit(station, new Vector3(x, 5, z), new Vector3(0, -1, 0), 5)?.y ?? 0;
            const top = firstHit(station, new Vector3(x, 0.2, z), new Vector3(0, 1, 0), 5)?.y ?? 0;
            return { x, z, roofed: roofs(x, z), gap: roof - top };
        });
        expect(gaps.filter(({ roofed, gap }) => !roofed || gap > 0.03)).toEqual([]);
    });

    it('puts no post through a parasol', () => {
        const shaded = insideAny(parasolRoofs());
        const posts = stationFootprints().map((post) => ringCentre(points(post)));
        expect(posts.filter(({ x, y }) => shaded(x, y))).toEqual([]);
    });
});

describe('the tubes of the Incredicoaster', () => {
    const { pier } = pierCoasters(RESORT);
    const length = pier.getLength();

    it.each(TUBES.map((tube) => [tube.name, tube] as const))(
        'have no leg of a frame standing in them: %s',
        (_, tube) => {
            const [start, end] = tubeSpan(pier, tube);
            const body = new Vector3(0.28, 0.12, 0.05);
            const struck = Array.from({ length: Math.floor((end - start) / 0.03) }, (__, i) => {
                const share = (start + i * 0.03) / length;
                const [at, ahead] = [pier.getPointAt(share), pier.getTangentAt(share)];
                return { at: at.addScaledVector(upright(at, ahead), 0.12), ahead };
            }).filter(({ at, ahead }) => strikes(land, at, ahead, body));
            expect(struck.map(({ at }) => at.toArray())).toEqual([]);
        },
    );
});

describe('the parasols of the waterfront', () => {
    const poles = parasolPoles();

    it('stand on dry land', () => {
        const dry = dryLand(RESORT);
        const wet = poles.filter((pole) => points(pole).some(({ x, y }) => !dry(x, y)));
        expect(wet.map((pole) => ringCentre(points(pole)))).toEqual([]);
    });

    it('stand clear of the shops', () => {
        const pieces = createPieces();
        for (const add of [
            addPierMidway,
            addPierDecks,
            addPierGateway,
            addPierCanopy,
            addLamplightLounge,
            addStation,
        ])
            add(pieces);
        const mapped = new Mesh(
            toGeometry(buildingMesh(RESORT, createRandom(3))),
            new MeshBasicMaterial({ side: DoubleSide }),
        );
        const shops = sceneryOf(pieces.build(createUniforms()), mapped);
        const body = new Vector3(0.14, 0.3, 0.14);
        const caught = poles
            .map((pole) => ringCentre(points(pole)))
            .filter(({ x, y: z }) =>
                strikes(shops, new Vector3(x, 0.25, z), new Vector3(0, 0, 1), body),
            );
        expect(caught).toEqual([]);
    });
});

describe("the lagoon's hedges and fountain", () => {
    const beds = lagoonBeds().map(points);
    const onBed = (x: number, z: number) => beds.some((bed) => contains(bed, x, z));

    it('have nobody watching the show from them', () => {
        expect(audience(RESORT).filter(({ x, z }) => onBed(x, z))).toEqual([]);
    });

    it('have nobody walking across them', () => {
        const near = bigCrowd.filter(
            ({ from: [x, z] }) => x > -29 && x < -18 && z > 33.5 && z < 38,
        );
        expect(near.length).toBeGreaterThan(200);
        const crossing = near.filter(({ from, to }) =>
            Array.from({ length: 41 }, (_, i) => i / 40).some((share) =>
                onBed(from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share),
            ),
        );
        expect(crossing).toEqual([]);
    });
});
