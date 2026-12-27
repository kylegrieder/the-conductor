import { Mesh, Object3D, Points } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { createDecorations, outfitsFor } from '../page/scene/decor';
import { STREET, TOWN_TREE } from '../page/scene/decor/places';
import { alongEdges, eavesOf, roofsIn } from '../page/scene/decor/surfaces';
import { createUniforms } from '../page/scene/materials';
import { createPieces } from '../page/scene/pieces';
import { dressAt, type Dress } from '../shared/seasons';
import { RESORT } from './map-fixture';
import { BoxGeometry } from 'three';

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

    it('adds nothing that arrives after the park has gone', async () => {
        const decorations = createDecorations({ map: RESORT, uniforms, sources: [] }, vi.fn());
        decorations.wear(WINTER);
        decorations.stop();
        await new Promise((resolve) => setTimeout(resolve, 200));
        expect(decorations.object.children).toHaveLength(0);
    });
});

describe('what the seasons put up', () => {
    const site = { map: RESORT, uniforms, sources: [] };
    const built: Object3D[] = [];
    beforeAll(async () => {
        const { dressForWinter } = await import('../page/scene/decor/winter');
        const { dressForHalloween } = await import('../page/scene/decor/halloween');
        const { dressMansion } = await import('../page/scene/decor/mansion');
        const { dressSmallWorld } = await import('../page/scene/decor/small-world');
        built.push(
            ...[dressForWinter, dressForHalloween, dressMansion, dressSmallWorld].map((f) =>
                f(site),
            ),
        );
    }, 30_000);

    it('is light enough for a small screen', () => {
        for (const outfit of built) {
            let [triangles, draws] = [0, 0];
            outfit.traverse((part) => {
                if (part instanceof Mesh) triangles += (part.geometry.index?.count ?? 0) / 3;
                if (part instanceof Mesh || part instanceof Points) draws++;
            });
            expect(triangles).toBeGreaterThan(100);
            expect(triangles).toBeLessThan(40_000);
            expect(draws).toBeLessThan(7);
        }
    });

    it('hangs the garlands between the two sides of Main Street, clear of the tree', () => {
        expect(STREET.east).toBeGreaterThan(STREET.west);
        for (const z of STREET.swags)
            expect(TOWN_TREE.z - TOWN_TREE.radius - z).toBeGreaterThan(0.5);
    });
});
