import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { isRebuilt } from '../page/2001/downtown';
import { FACTS } from '../page/2001/facts';
import { asOf2001, oldRailroad, TIMON } from '../page/2001/map-2001';
import { momentAt } from '../page/2001/opening-day';
import { CINEMA, OPEN_GROUND, SOLID } from '../page/2001/solid';
import { SPOTS } from '../page/2001/views';
import { oldCurve } from '../page/2001/railroad';
import { inCarsLand, inGalaxy, LATER } from '../page/2001/regions';
import { unpackMap } from '../page/map/packed-map';
import resort from '../page/map/resort.json';
import type { Flat, ResortMap } from '../page/map/types';
import { airfieldFootprints, HANGAR } from '../page/scene/airfield';
import { planCrowd } from '../page/scene/crowd-plan';
import { backlotFootprints } from '../page/scene/hollywood-backlot';
import { boulevardFootprints } from '../page/scene/hollywood-boulevard';
import { RING_BAR, SITE, TOWERS } from '../page/scene/downtown-east';
import { DRUM, LAWN, STAGE } from '../page/scene/downtown-west';
import { landFootprints } from '../page/scene/land-footprints';
import { roofBays } from '../page/scene/parking-structures';
import { railroadCurve } from '../page/scene/railroad-line';
import { rideBulbs, ridePools } from '../page/scene/ride-lights';
import { contains, extent, points, ring, ringCentre, segments } from '../page/scene/outline';
import { streetLamps } from '../page/scene/street-furniture';
import { townLamps } from '../page/scene/town-lamps';

const today = unpackMap<ResortMap>(resort);
const then = asOf2001(today);
const middle = (outline: Flat) => {
    const all = points(outline);
    const sum = all.reduce((total, at) => total.add(at));
    return sum.divideScalar(all.length);
};

describe('the map of 2001', () => {
    it('has nothing built on Galaxy’s Edge or Cars Land', () => {
        // All but the ranch, which stood where Galaxy’s Edge was built
        const kept = then.buildings.filter((each) => !SOLID.includes(each));
        for (const { outline } of kept) {
            const { x, y } = middle(outline);
            expect(inGalaxy(x, y) || inCarsLand(x, y)).toBe(false);
        }
        expect(kept.length).toBeLessThan(today.buildings.length);
        const kinds = then.props.map(({ kind }) => kind);
        for (const kind of ['falcon', 'carthay', 'courthouse', 'cone'])
            expect(kinds).not.toContain(kind);
        for (const kind of ['zephyr', 'observatron', 'carrousel', 'mansion'])
            expect(kinds).toContain(kind);
    });

    it('has Toontown’s Downtown, but not the hall of Runaway Railway behind it', () => {
        const covers = (map: ResortMap, x: number, z: number) =>
            map.buildings.some(({ outline }) => contains(ring(outline), x, z));
        const [shops, hall] = [
            [9.5, -69],
            [2, -76],
        ] as const;
        expect([covers(today, ...shops), covers(today, ...hall)]).toEqual([true, true]);
        expect([covers(then, ...shops), covers(then, ...hall)]).toEqual([true, false]);
        const known = today.rides.length - then.rides.length;
        expect(known).toBeGreaterThan(0);
        // Roger Rabbit's taxi ride opened in 1994
        expect(then.rides.some(({ x, z }) => Math.hypot(x - 8.5, z + 67.5) < 1.6)).toBe(
            today.rides.some(({ x, z }) => Math.hypot(x - 8.5, z + 67.5) < 1.6),
        );
    });

    it('parks cars where Cars Land is', () => {
        expect(then.parking).toContain(TIMON);
        expect(inCarsLand(8, 38)).toBe(true);
    });

    it('runs the railroad in one closed loop round a longer river', () => {
        const line = points(oldRailroad(today.railroad));
        expect(line[0]?.distanceTo(line.at(-1) ?? line[0])).toBe(0);
        const longest = Math.max(...segments(then.railroad).map(([a, b]) => a.distanceTo(b)));
        expect(longest).toBeLessThan(
            Math.max(8, ...segments(today.railroad).map(([a, b]) => a.distanceTo(b))) + 0.01,
        );
        const loop = line.slice(0, -1);
        for (const [x, z] of [
            [-26, -53.5],
            [0, -47],
            [-20, -20],
            [20, -30],
        ] as const)
            expect(contains(loop, x, z), `${x}, ${z}`).toBe(true);
        // It passes between Toontown and the rest of the park
        expect(contains(loop, -1, -62)).toBe(true);
        expect(contains(loop, -1, -68)).toBe(false);
        const river = then.water.map(({ outline }) => points(outline));
        expect(river.some((shore) => contains(shore, -26, -53.5))).toBe(true);
        expect(today.water.some(({ outline }) => contains(points(outline), -24, -53.8))).toBe(
            false,
        );
    });

    it('leaves today’s map as it was', () => {
        expect(today).toEqual(unpackMap<ResortMap>(resort));
    });
});

describe('the opening day of 2001', () => {
    it('is 8 February in Anaheim', () => {
        const parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Los_Angeles',
            dateStyle: 'short',
            timeStyle: 'short',
        });
        expect(parts.format(momentAt(0)).replace(/\s/g, ' ')).toBe('2/8/01, 12:00 AM');
    });
});

describe('the cards of 2001', () => {
    it('are complete, and each has a place on the map', () => {
        expect(Object.keys(SPOTS).toSorted()).toEqual(FACTS.map(({ id }) => id).toSorted());
        for (const { name, was, now, opened, closed } of FACTS)
            for (const words of [name, was, now, opened, closed]) expect(words).not.toBe('');
    });

    it('hold nothing that opened after the day shown, or had gone before the park shut it', () => {
        for (const { name, opened, closed } of FACTS) {
            const year = Number(/\d{4}/.exec(opened)?.[0]);
            expect(year, name).toBeLessThanOrEqual(2001);
            const last = Number(/\d{4}/.exec(closed)?.[0] ?? 2001);
            expect(last, name).toBeGreaterThanOrEqual(1998);
        }
    });
});

describe('Downtown Disney in 2001', () => {
    const isLater = (x: number, z: number, y = 0.3) => isRebuilt(new Vector3(x, y, z));

    it('leaves out what has been rebuilt since', () => {
        for (const { x, z } of [STAGE, { x: LAWN.x[0], z: LAWN.z[1] }, RING_BAR, DRUM])
            expect(isLater(x, z)).toBe(true);
        for (const [x, z] of SITE) expect(isLater(x, z)).toBe(true);
    });

    it('keeps the shops, the jungle restaurant and the jazz club', () => {
        for (const [x, z] of [
            [-54.3, -4.5],
            [-42.8, 1.95],
            [-35.5, -2.4],
            [-37.5, 3],
            [-30, 1.3],
        ] as const)
            expect(isLater(x, z)).toBe(false);
    });

    it('keeps each fluted tower whole', () => {
        for (const { x, z, wide } of TOWERS)
            for (let i = 0; i < 16; i++) {
                const reach = wide * 0.8;
                const [sin, cos] = [Math.sin(i * 0.4), Math.cos(i * 0.4)];
                expect(isLater(x + sin * reach, z + cos * reach)).toBe(false);
            }
    });

    it('keeps guests from walking through the corner of ESPN Zone', () => {
        const solid = then.buildings.map(({ outline }) => ring(outline));
        for (const [x, z] of [
            [-58.05, 0.1],
            [-58.55, 0.6],
        ] as const)
            expect(solid.some((outline) => contains(outline, x, z))).toBe(true);
    });

    it('leaves nothing solid where a kiosk or a canopy of today has gone', () => {
        const left = landFootprints(then).map((outline) => ringCentre(ring(outline)));
        for (const open of OPEN_GROUND)
            expect(left.filter(({ x, y }) => contains(ring(open), x, y))).toEqual([]);
    });

    it('keeps the cinema clear of the monorail', () => {
        const { x, z } = CINEMA;
        const near = then.monorail
            .flatMap((line) => segments(line))
            .flatMap(([from, to]) =>
                Array.from({ length: 21 }, (_, i) => from.clone().lerp(to, i / 20)),
            )
            .filter(
                (at) =>
                    Math.max(x[0] - at.x, at.x - x[1]) < 0.3 &&
                    Math.max(z[0] - at.y, at.y - z[1]) < 0.3,
            );
        expect(near).toEqual([]);
    });
});

describe('the models of 2001', () => {
    it('stand clear of every building that is still drawn', () => {
        const { x, z, w, d } = HANGAR;
        const [west, east, north, south] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
        const hangar = [west, north, east, north, east, south, west, south];
        const others = [
            ...then.buildings.filter((each) => !SOLID.includes(each)).map(({ outline }) => outline),
            ...boulevardFootprints(),
            ...backlotFootprints(),
            ...airfieldFootprints(),
            hangar,
        ].map((outline) => points(outline));
        // Joined on purpose: the limousines' front and the theatre behind the rotunda.
        const joined = ([ax, az]: readonly [number, number]) =>
            (ax > 14 && ax < 19 && az > 8.9 && az < 9.5) || (ax > -23.5 && ax < -18.3 && az > 29);
        const inside = SOLID.flatMap(({ outline }) => {
            const shape = points(outline);
            const { x0, x1, z0, z1 } = extent(shape);
            const grid = Array.from({ length: 21 }, (_, i) => i / 20);
            return grid
                .flatMap((a) => grid.map((b) => [x0 + (x1 - x0) * a, z0 + (z1 - z0) * b] as const))
                .filter(
                    (at) =>
                        !joined(at) &&
                        contains(shape, ...at) &&
                        others.some((each) => contains(each, ...at)),
                );
        });
        expect(inside.map((at) => at.map((n) => n.toFixed(1)).join())).toEqual([]);
    });

    it('have no tree growing through them', () => {
        const trees = [...points(then.trees), ...points(then.surveyedTrees)];
        for (const { outline } of SOLID) {
            const shape = points(outline);
            const inside = trees.filter(({ x, y }) => contains(shape, x, y));
            expect(inside, `${outline.slice(0, 2).join(', ')}`).toEqual([]);
        }
    });

    it('have no guest standing in their walls', () => {
        const crowds = [13, 14].map((seed) => planCrowd(then, seed, 3000));
        for (const { guests } of crowds) expect(guests.length).toBeGreaterThan(2000);
        const stops = crowds.flatMap((crowd) => crowd.stops);
        const shapes = SOLID.map(({ outline }) => points(outline));
        const inside = stops
            .flat()
            .filter(({ spot: [x, z] }) => shapes.some((shape) => contains(shape, x, z)));
        expect(inside.map(({ spot }) => spot)).toEqual([]);
    });
});

describe('what came after 2001', () => {
    it('is not lit at night, walked on or walled off', () => {
        const isGone = (x: number, z: number) => LATER.some((has) => has(x, z));
        expect(ridePools(today).some(({ x, z }) => isGone(x, z))).toBe(true);
        expect(ridePools(then).filter(({ x, z }) => isGone(x, z))).toEqual([]);
        const { positions } = rideBulbs(then);
        for (let i = 0; i < positions.length; i += 3)
            expect(isGone(positions[i] ?? 0, positions[i + 2] ?? 0)).toBe(false);
        const solid = landFootprints(then).map((outline) => ringCentre(ring(outline)));
        expect(solid.filter(({ x, y }) => isGone(x, y))).toEqual([]);
        expect(landFootprints(then).length).toBeLessThan(landFootprints(today).length);
    });
});

describe('the second parking structure', () => {
    const onIt = ({ x, z }: { readonly x: number; readonly z: number }) =>
        x > -83.1 && x < -58.1 && z > -56.6 && z < -42.4;

    it('has lamps and cars on its roof today, and neither in 2001', () => {
        const lampsOf = (map: ResortMap) =>
            townLamps(map, streetLamps(map)).filter(({ base, x, z }) => base > 0 && onIt({ x, z }));
        const carsOf = (map: ResortMap) =>
            roofBays(map).filter(({ at: [x, , z] }) => onIt({ x, z }));
        expect(lampsOf(today).length).toBeGreaterThan(5);
        expect(carsOf(today).length).toBeGreaterThan(50);
        expect(lampsOf(then)).toEqual([]);
        expect(carsOf(then)).toEqual([]);
    });
});

describe('the railroad of 2001', () => {
    it('climbs no steeper than today, and is down before the head of the river', () => {
        const curve = oldCurve(then);
        const spots = curve.getSpacedPoints(1200);
        const steepest = (all: readonly Vector3[]) =>
            Math.max(
                ...all
                    .slice(1)
                    .map(
                        (to, i) =>
                            Math.abs(to.y - (all[i]?.y ?? to.y)) /
                            Math.hypot(to.x - (all[i]?.x ?? 0), to.z - (all[i]?.z ?? 0)),
                    ),
            );
        const now = railroadCurve(today.railroad).getSpacedPoints(1200);
        expect(steepest(spots)).toBeLessThan(steepest(now) * 1.3);
        const north = spots.filter(({ x, z }) => x < -12 && z < -46);
        expect(north.length).toBeGreaterThan(20);
        for (const { y } of north) expect(y).toBeLessThan(0.12);
    });

    it('is not crossed by guests at the level of the rails where it differs from today’s', () => {
        const spots = oldCurve(then)
            .getSpacedPoints(1500)
            .filter(({ x, y, z }) => y < 0.2 && x < -8 && z < -38);
        const onRails = planCrowd(then, 13, 3000)
            .stops.flat()
            .filter(({ spot: [x, z] }) =>
                spots.some((at) => Math.hypot(at.x - x, at.z - z) < 0.12),
            );
        expect(onRails.map(({ spot }) => spot)).toEqual([]);
    });
});
