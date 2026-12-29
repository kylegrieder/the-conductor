import { DoubleSide, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { buildingMesh } from '../page/scene/building-mesh';
import { RING } from '../page/scene/columns';
import { clearWalks } from '../page/scene/crowd-plan';
import { footings } from '../page/scene/footings';
import { landFootprints } from '../page/scene/land-footprints';
import { FOOT, rockAt } from '../page/scene/matterhorn-rock';
import { segments } from '../page/scene/outline';
import { raisedAt } from '../page/scene/raised-ways';
import { createRandom } from '../page/scene/random';
import { toGeometry } from '../page/scene/triangle-list';
import { RIDES } from '../shared/rides';
import { RESORT } from './map-fixture';
import { covers, insideAny, sceneryOf } from './sweep';

const named = RESORT.rides.map((ride) => ({
    ...ride,
    name: RIDES.find(({ id }) => id === ride.id)?.name ?? ride.id,
}));

describe('the wait towers', () => {
    const feet = footings(RESORT);

    it('all start on the ground, or on the deck that their queue stands on', () => {
        const wrong = named.filter(({ id, x, z }) => feet.get(id) !== raisedAt(x, z));
        expect(wrong.map(({ name }) => name)).toEqual([]);
        expect(Math.max(...feet.values())).toBeLessThan(0.4);
    });

    it('start in the open, not inside a building or a mountain', () => {
        const walls = new Mesh(
            toGeometry(buildingMesh(RESORT, createRandom(3))),
            new MeshBasicMaterial({ side: DoubleSide }),
        );
        const scenery = sceneryOf(walls);
        const drawn = insideAny(landFootprints(RESORT));
        const inside = named.filter(
            ({ x, z }) => drawn(x, z) || covers(scenery, new Vector3(x, 0.05, z), 'up', 8),
        );
        expect(inside.map(({ name }) => name)).toEqual([]);
    });

    it('start beside a path that guests can walk', () => {
        const clear = clearWalks(RESORT);
        const lines = RESORT.paths.flatMap(segments);
        const far = named.filter(({ x, z }) => {
            const nearest = Math.min(
                ...lines.map(([a, b]) => {
                    const [dx, dz] = [b.x - a.x, b.y - a.y];
                    const share = ((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz || 1);
                    const t = Math.min(1, Math.max(0, share));
                    return Math.hypot(a.x + dx * t - x, a.y + dz * t - z);
                }),
            );
            return nearest > 1 || !clear([x - 0.02, z], [x + 0.02, z]);
        });
        expect(far.map(({ name }) => name)).toEqual([]);
    });

    it('leave room between their rings', () => {
        const close = named.flatMap((a, i) =>
            named
                .slice(i + 1)
                .filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < RING * 1.55)
                .map((b) => `${a.name} and ${b.name}`),
        );
        expect(close).toEqual([]);
    });

    it('start the Matterhorn’s at its northern foot', () => {
        const ride = named.find(({ name }) => name === 'Matterhorn Bobsleds');
        if (!ride) throw new Error('The Matterhorn is missing');
        expect(ride.z).toBeLessThan(FOOT[1] - 3);
        expect(Math.hypot(ride.x - FOOT[0], ride.z - FOOT[1])).toBeLessThan(6);
        expect(rockAt(ride.x, ride.z)).toBeLessThan(0);
    });
});
