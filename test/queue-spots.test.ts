import { describe, expect, it } from 'vitest';

import { dryLand } from '../page/scene/dry-land';
import { contains, ring } from '../page/scene/outline';
import { LONGEST_QUEUE, queueRing, queueSlots, queueSpots } from '../page/scene/queue-spots';
import { RESORT } from './map-fixture';

const spots = queueSpots(RESORT);
const buildings = RESORT.buildings.map(({ outline }) => ring(outline));

describe('queueSpots', () => {
    it('keeps most of every 45-minute queue outside the buildings', () => {
        const hidden = RESORT.rides.filter(({ id }) => {
            const spot = spots.get(id);
            if (!spot) return true;
            const figures = Array.from({ length: 45 }, (_, slot) => queueRing(slot));
            const inside = figures.filter(([dx, dz]) =>
                buildings.some((outline) => contains(outline, spot[0] + dx, spot[1] + dz)),
            );
            return inside.length > 45 * 0.4;
        });
        expect(hidden).toEqual([]);
    });

    it('winds every queue around the water, never over it', () => {
        const dry = dryLand(RESORT);
        const swimming = RESORT.rides.filter(({ id, x, z }) => {
            const [left, top] = spots.get(id) ?? [x, z];
            return queueSlots(dry, [left, top]).some((slot) => {
                const [dx, dz] = queueRing(slot);
                return !dry(left + dx, top + dz);
            });
        });
        expect(swimming.map(({ id }) => id)).toEqual([]);
    });

    it('still finds room for an hour of waiting at every ride', () => {
        const dry = dryLand(RESORT);
        const lengths = RESORT.rides.map(({ id, x, z }) => {
            return queueSlots(dry, spots.get(id) ?? [x, z]).length;
        });
        expect(Math.min(...lengths)).toBeGreaterThanOrEqual(60);
        expect(Math.max(...lengths)).toBe(LONGEST_QUEUE);
    });

    it('keeps people out of the swings and the other spinning rides', () => {
        const spinning = RESORT.props.filter(({ kind }) =>
            ['swings', 'zephyr', 'carrousel'].includes(kind),
        );
        expect(spinning).toHaveLength(3);
        const inside = spinning.map(({ x, z }) =>
            [...spots.values()]
                .flatMap((spot) =>
                    Array.from({ length: 45 }, (_, slot) => queueRing(slot)).map(
                        ([dx, dz]) => [spot[0] + dx, spot[1] + dz] as const,
                    ),
                )
                .filter(([px, pz]) => Math.hypot(px - x, pz - z) < 1.1),
        );
        expect(inside.map((people) => people.length).filter((count) => count > 5)).toEqual([]);
    });

    it('gives every moved queue its own place', () => {
        const moved = RESORT.rides.filter(({ id, x, z }) => {
            const spot = spots.get(id);
            return spot?.[0] !== x || spot[1] !== z;
        });
        const crowded = moved.flatMap(({ id }) => {
            const [x, z] = spots.get(id) ?? [0, 0];
            return [...spots]
                .filter(
                    ([other, spot]) => other !== id && Math.hypot(spot[0] - x, spot[1] - z) < 1.5,
                )
                .map(([other]) => [id, other]);
        });
        expect(crowded).toEqual([]);
    });

    it('keeps queues off the water', () => {
        const lakes = RESORT.water.map(({ outline, holes }) => [ring(outline), ...holes.map(ring)]);
        const wet = RESORT.rides.filter(({ id }) => {
            const [x, z] = spots.get(id) ?? [0, 0];
            const swimming = Array.from({ length: 30 }, (_, slot) => queueRing(slot)).filter(
                ([dx, dz]) =>
                    lakes.some(
                        ([shore, ...islands]) =>
                            shore &&
                            contains(shore, x + dx, z + dz) &&
                            !islands.some((island) => contains(island, x + dx, z + dz)),
                    ),
            );
            return swimming.length > 15;
        });
        expect(wet).toEqual([]);
    });

    it('stays close to the ride', () => {
        const far = RESORT.rides.filter(({ id, x, z }) => {
            const [spotX, spotZ] = spots.get(id) ?? [Infinity, Infinity];
            return Math.hypot(spotX - x, spotZ - z) > 10;
        });
        expect(far).toEqual([]);
    });

    it('leaves a queue at its ride when it is already in the open', () => {
        const unmoved = RESORT.rides.filter(({ id, x, z }) => {
            const spot = spots.get(id);
            return spot?.[0] === x && spot[1] === z;
        });
        expect(unmoved.length).toBeGreaterThan(15);
    });
});
