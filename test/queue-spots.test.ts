import { describe, expect, it } from 'vitest';

import { dryLand } from '../page/scene/dry-land';
import { villageFootprints } from '../page/scene/fantasyland';
import { contains, ring } from '../page/scene/outline';
import { queueLines } from '../page/scene/queue-lines';
import { PARADE_WAY } from '../page/scene/parade-route';
import { LONGEST_QUEUE, OFF_PARADE, queueSpots } from '../page/scene/queue-spots';
import { peopleMoverPylons } from '../page/scene/tomorrowland';
import { RESORT } from './map-fixture';

const spots = queueSpots(RESORT);
const lines = [...queueLines(RESORT)].map(([id, people]) => ({ id, people }));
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

    it('keeps every line off the parades’ way', () => {
        const stood = lines.filter(({ people }) =>
            people.some(([px, pz]) =>
                PARADE_WAY.some(([x, z]) => Math.hypot(px - x, pz - z) < OFF_PARADE - 0.05),
            ),
        );
        expect(stood.map(({ id }) => id)).toEqual([]);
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

    it('forms lines two abreast rather than rings', () => {
        const ragged = lines.filter(({ people }) => {
            const steps = people.slice(2).map(([x, z], i) => {
                const [px, pz] = people[i] ?? [x, z];
                return Math.hypot(x - px, z - pz);
            });
            return steps.filter((step) => step < 0.13).length < steps.length * 0.7;
        });
        expect(ragged.map(({ id }) => id)).toEqual([]);
    });

    it('keeps the queues out of each other', () => {
        const everybody = lines.flatMap(({ id, people }) => people.map(([x, z]) => ({ id, x, z })));
        const mixed = everybody.filter(({ id, x, z }) =>
            everybody.some(
                (other) => other.id !== id && Math.hypot(other.x - x, other.z - z) < 0.25,
            ),
        );
        expect(mixed).toEqual([]);
    });

    it('starts each line within sight of its ride', () => {
        const far = lines.filter(({ id, people: [front] }) => {
            const ride = RESORT.rides.find((known) => known.id === id);
            return !ride || !front || Math.hypot(front[0] - ride.x, front[1] - ride.z) > 10;
        });
        expect(far.map(({ id }) => id)).toEqual([]);
    });
});
