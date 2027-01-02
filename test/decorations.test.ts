import { BoxGeometry, Group, Mesh, Object3D, Points, Vector2, Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { buildingParts } from '../page/scene/buildings';
import { walkers } from '../page/scene/crowd-plan';
import { createDecorations, outfitsFor, type Builders } from '../page/scene/decor';
import { dressForHalloween } from '../page/scene/decor/halloween';
import { createDecor } from '../page/scene/decor/kit';
import { dressForLunarNewYear } from '../page/scene/decor/lunar-new-year';
import { dressMansion } from '../page/scene/decor/mansion';
import {
    BUNTING_ALONG,
    buntingAt,
    DOWNTOWN_TREE,
    GARLANDS,
    POINSETTIAS,
    STREET,
    TOWN_TREE,
} from '../page/scene/decor/places';
import { dressSmallWorld } from '../page/scene/decor/small-world';
import { alongEdges, eavesOf, roofsIn } from '../page/scene/decor/surfaces';
import { dressForWinter } from '../page/scene/decor/winter';
import { PLANTERS } from '../page/scene/downtown-furniture';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { createPieces } from '../page/scene/pieces';
import { toEdge } from '../page/scene/plain-walls';
import { createRandom } from '../page/scene/random';
import { addResortWest } from '../page/scene/resort-west';
import { dressAt, type Dress } from '../shared/seasons';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf, strikes } from './sweep';

const PLAIN: Dress = { season: undefined, mansion: false, smallWorld: false };
const WINTER: Dress = { season: 'winter', mansion: true, smallWorld: true };
const AUTUMN: Dress = { season: 'halloween', mansion: true, smallWorld: false };
const uniforms = createUniforms();

function house(): Object3D {
    const pieces = createPieces();
    pieces.group(0, 0)(new BoxGeometry(2, 1, 1), '#ffffff', [0, 0.5, 0]);
    return pieces.build(uniforms);
}
const shownIn = (object: Object3D) => object.children.filter(({ visible }) => visible).length;

describe('the roofs that decorations are fitted to', () => {
    const roofs = roofsIn(
        [house()],
        [
            [-2, 0.2, -2],
            [2, 2, 2],
        ],
    );

    it('are the upward faces, and not the walls', () => {
        expect(roofs).toHaveLength(2);
        for (const corner of roofs.flat()) expect(corner.y).toBeCloseTo(1);
    });

    it('have eaves round the outside, but not across the middle', () => {
        const long = eavesOf(roofs).reduce((sum, [from, to]) => sum + from.distanceTo(to), 0);
        expect(long).toBeCloseTo(6);
        expect(alongEdges(eavesOf(roofs), 0.5)).toHaveLength(12);
    });
});

describe('dressing the resort', () => {
    it('chooses outfits by the day', () => {
        expect(outfitsFor(dressAt(Date.parse('2026-12-27T20:00:00Z')))).toEqual([
            'winter',
            'mansion',
            'smallWorld',
        ]);
        expect(outfitsFor(PLAIN)).toEqual([]);
    });

    it('changes from one season to another and back, making each outfit once', async () => {
        const changed = vi.fn();
        const site = { map: RESORT, uniforms, sources: [house()] };
        const decorations = createDecorations(site, changed);
        decorations.wear(WINTER);
        await vi.waitFor(() => expect(shownIn(decorations.object)).toBe(3), 8000);
        decorations.wear(AUTUMN);
        await vi.waitFor(() => expect(decorations.object.children).toHaveLength(4), 8000);
        expect(shownIn(decorations.object)).toBe(2);
        decorations.wear(PLAIN);
        expect(shownIn(decorations.object)).toBe(0);
        decorations.wear(WINTER);
        expect(shownIn(decorations.object)).toBe(3);
        expect(decorations.object.children).toHaveLength(4);
        expect(changed).toHaveBeenCalled();
    }, 20_000);

    // Builders that arrive only when a test lets them
    function delayed() {
        const arrivals: { arrive(): void; fail(): void }[] = [];
        const outfit = () => new Object3D();
        const load = () =>
            new Promise<typeof outfit>((resolve, reject) => {
                arrivals.push({
                    arrive: () => resolve(outfit),
                    fail: () => reject(new Error('offline')),
                });
            });
        const builders: Builders = {
            winter: load,
            halloween: load,
            lunar: load,
            mansion: load,
            smallWorld: load,
        };
        const only = { ...PLAIN, season: 'winter' as const };
        const site = { map: RESORT, uniforms, sources: [] };
        const decorations = createDecorations(site, vi.fn(), builders);
        return { arrivals, only, decorations };
    }
    const settle = () => new Promise((resolve) => setTimeout(resolve));

    it('tells when everything worn has arrived', async () => {
        const { arrivals, only, decorations } = delayed();
        const settled = vi.fn();
        decorations.wear(only);
        void decorations.settled().then(settled);
        await settle();
        expect(settled).not.toHaveBeenCalled();
        arrivals[0]?.arrive();
        await settle();
        expect(settled).toHaveBeenCalled();
    });

    it('adds nothing that arrives after the park has gone', async () => {
        const { arrivals, only, decorations } = delayed();
        decorations.wear(only);
        decorations.stop();
        arrivals[0]?.arrive();
        await settle();
        expect(decorations.object.children).toHaveLength(0);
    });

    it('keeps an outfit hidden if its season has passed when it arrives', async () => {
        const { arrivals, only, decorations } = delayed();
        decorations.wear(only);
        decorations.wear(PLAIN);
        arrivals[0]?.arrive();
        await settle();
        expect(decorations.object.children).toHaveLength(1);
        expect(shownIn(decorations.object)).toBe(0);
    });

    it('asks again for an outfit that did not arrive, but never twice at once', async () => {
        const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const { arrivals, only, decorations } = delayed();
        decorations.wear(only);
        decorations.wear(only);
        expect(arrivals).toHaveLength(1);
        arrivals[0]?.fail();
        await settle();
        decorations.wear(only);
        expect(arrivals).toHaveLength(2);
        arrivals[1]?.arrive();
        await settle();
        expect(shownIn(decorations.object)).toBe(1);
        expect(warned).toHaveBeenCalledOnce();
        warned.mockRestore();
    });
});

describe('what the seasons put up', () => {
    const buildings = new Group();
    for (const build of buildingParts(RESORT, uniforms, createRandom(7))) buildings.add(build());
    const sources = [buildings, createLandmarks(RESORT, uniforms).solid];
    const site = { map: RESORT, uniforms, sources };
    const built = new Map<string, Object3D>();
    beforeAll(async () => {
        built.set('winter', await dressForWinter(site));
        built.set('halloween', dressForHalloween(site));
        built.set('lunar new year', dressForLunarNewYear(site));
        built.set('mansion', dressMansion(site));
        built.set('small world', dressSmallWorld(site));
    }, 30_000);

    const winter = () => built.get('winter') ?? new Group();

    it('is light enough for a small screen', () => {
        for (const [name, outfit] of built) {
            let [triangles, draws] = [0, 0];
            outfit.traverse((part) => {
                if (part instanceof Mesh) triangles += (part.geometry.index?.count ?? 0) / 3;
                if (part instanceof Mesh || part instanceof Points) draws++;
            });
            expect(triangles, name).toBeGreaterThan(100);
            expect(triangles, name).toBeLessThan(60_000);
            // Each region is drawn apart, so that those out of view are skipped
            expect(draws, name).toBeLessThan(15);
        }
    });

    it('lights each tree in all of its colours', () => {
        const decor = createDecor(site, 1);
        const bulbs = ['#ff0000', '#00ff00', '#0000ff', '#ffff00'];
        decor.tree([0, 0, 0], { tall: 1, wide: 0.3, bulbs });
        const lights = decor.build().children.find((part) => part instanceof Points);
        const { array } = (lights as Points).geometry.getAttribute('color');
        const seen = new Set<string>();
        for (let i = 0; i < array.length; i += 3)
            seen.add([0, 1, 2].map((j) => ((array[i + j] ?? 0) > 0.5 ? 1 : 0)).join(''));
        for (const colour of ['100', '010', '001', '110']) expect(seen).toContain(colour);
    });

    it('hangs the bunting on the fronts of the shops, where the street can see it', () => {
        const scenery = sceneryOf(...sources);
        const middle = (STREET.west + STREET.east) / 2;
        const wrong = (['west', 'east'] as const).flatMap((side) =>
            BUNTING_ALONG.flatMap((z) => {
                const x = buntingAt(side, z);
                if (x === undefined) return [];
                const way = new Vector3(Math.sign(x - middle), 0, 0);
                const wall = Math.abs(x - middle);
                const hit = firstHit(scenery, new Vector3(middle, 0.58, z), way, 2);
                const behind = hit ? Math.abs(hit.x - middle) - wall : 9;
                return behind > 0 && behind < 0.2
                    ? []
                    : [`${side} ${z.toFixed(2)} ${behind.toFixed(3)}`];
            }),
        );
        expect(wrong).toEqual([]);
    });

    it('lays one unbroken blanket of snow over the roofs of the castle', () => {
        const [roofs, dressed] = [sceneryOf(...sources), sceneryOf(winter())];
        const down = new Vector3(0, -1, 0);
        let [covered, all] = [0, 0];
        for (let x = -0.3; x <= 1.1; x += 0.05) {
            for (let z = -41.2; z <= -40.4; z += 0.05) {
                const roof = firstHit(roofs, new Vector3(x, 6, z), down, 6);
                if (!roof || roof.y < 1.9) continue;
                all++;
                const snow = firstHit(dressed, new Vector3(x, 6, z), down, 6);
                if (snow && snow.y > roof.y - 0.01) covered++;
            }
        }
        expect(all).toBeGreaterThan(80);
        expect(covered / all).toBeGreaterThan(0.95);
    });

    it('hangs a wreath over the gate of the castle, clear of the people below', () => {
        const dressed = sceneryOf(winter());
        const north = new Vector3(0, 0, -1);
        expect(firstHit(dressed, new Vector3(0.4, 1.14, -39.5), north, 0.58)).toBeDefined();
        expect(firstHit(dressed, new Vector3(0.4, 0.3, -39.5), north, 1)).toBeUndefined();
    });

    it('puts nothing inside the hotels and shops west of the parks', () => {
        const pieces = createPieces();
        addResortWest(pieces);
        const scenery = sceneryOf(pieces.build(uniforms));
        const inPlanter = ({ x, z }: Vector3) =>
            PLANTERS.some(([px, pz]) => Math.hypot(px - x, pz - z) < 0.2);
        const stuck = new Set<string>();
        built.get('winter')?.traverse((part) => {
            if (!(part instanceof Mesh)) return;
            const position = part.geometry.getAttribute('position');
            for (let i = 0; i < position.count; i++) {
                const at = new Vector3().fromBufferAttribute(position, i);
                if (at.x > -14 || inPlanter(at)) continue;
                if (strikes(scenery, at, new Vector3(0, 0, 1), new Vector3(0.02, 0.02, 0.02)))
                    stuck.add(`${at.x.toFixed(1)},${at.z.toFixed(1)}`);
            }
        });
        expect([...stuck]).toEqual([]);
    });

    it('stands clear of every guest', () => {
        const people = walkers(RESORT, createRandom(13), 6000);
        const spots = [
            [TOWN_TREE.x, TOWN_TREE.z, TOWN_TREE.radius],
            [POINSETTIAS.x, POINSETTIAS.z, POINSETTIAS.radius],
            [DOWNTOWN_TREE.x, DOWNTOWN_TREE.z, DOWNTOWN_TREE.half],
            ...GARLANDS.flatMap(({ posts }) => posts.map(([x, z]) => [x, z, 0.03] as const)),
        ] as const;
        const struck = people.filter(({ from, to }) =>
            spots.some(([x, z, radius]) => {
                const walk = [new Vector2(...from), new Vector2(...to)] as const;
                return toEdge(x, z, walk) < radius;
            }),
        );
        expect(struck).toEqual([]);
    });
});
