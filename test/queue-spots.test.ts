import { describe, expect, it } from 'vitest';

import { dryLand } from '../page/scene/dry-land';
import { villageFootprints } from '../page/scene/fantasyland';
import { contains, ring } from '../page/scene/outline';
import {
    LONGEST_QUEUE,
    queueRing,
    queueSlots,
    queueSpots,
    standingRoom,
} from '../page/scene/queue-spots';
import { peopleMoverPylons } from '../page/scene/tomorrowland';
import { RESORT } from './map-fixture';

const spots = queueSpots(RESORT);
const room = standingRoom(RESORT);
const lines = [...spots].map(([id, spot]) => ({
    id,
    people: queueSlots(room(spot), spot).map((slot) => {
        const [dx, dz] = queueRing(slot);
        return [spot[0] + dx, spot[1] + dz] as const;
    }),
}));
const buildings = RESORT.buildings.map(({ outline, holes = [] }) => ({
    walls: ring(outline),
    courts: holes.map(ring),
}));

describe('queueSpots', () => {
    it('keeps everybody in line outside the buildings', () => {
        const hidden = lines.filter(({ people }) =>
            people.some(([x, z]) =>
                buildings.some(
                    ({ walls, courts }) =>
                        contains(walls, x, z) && !courts.some((court) => contains(court, x, z)),
                ),
            ),
        );
        expect(hidden.map(({ id }) => id)).toEqual([]);
    });

    it('keeps everybody in line outside Fantasyland’s houses and rides', () => {
        const houses = villageFootprints().map(ring);
        const hidden = lines.filter(({ people }) =>
            people.some(([x, z]) => houses.some((house) => contains(house, x, z))),
        );
        expect(hidden.map(({ id }) => id)).toEqual([]);
    });

    it('winds every queue around the water, never over it', () => {
        const dry = dryLand(RESORT);
        const swimming = lines.filter(({ people }) => people.some(([x, z]) => !dry(x, z)));
        expect(swimming.map(({ id }) => id)).toEqual([]);
    });

    it('has room for the longest line at every ride', () => {
        const short = lines.filter(({ people }) => people.length < LONGEST_QUEUE);
        expect(short.map(({ id, people }) => [id, people.length])).toEqual([]);
    });

    it('keeps people out of the swings and the other spinning rides', () => {
        const spinning = RESORT.props.filter(({ kind }) =>
            ['swings', 'zephyr', 'carrousel', 'astro'].includes(kind),
        );
        expect(spinning).toHaveLength(4);
        const inside = lines.filter(({ people }) =>
            people.some(([px, pz]) =>
                spinning.some(({ x, z }) => Math.hypot(px - x, pz - z) < 1.1),
            ),
        );
        expect(inside.map(({ id }) => id)).toEqual([]);
    });

    it('keeps people out of the PeopleMover’s pylons', () => {
        const pylons = peopleMoverPylons(RESORT);
        const inside = lines.filter(({ people }) =>
            people.some(([px, pz]) => pylons.some(([x, z]) => Math.hypot(px - x, pz - z) < 0.12)),
        );
        expect(inside.map(({ id }) => id)).toEqual([]);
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
