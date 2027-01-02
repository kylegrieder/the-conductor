import { Quaternion, Vector3, type Mesh, type Object3D, type ShaderMaterial } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { Show } from '../shared/contract';
import { dryLand } from '../page/scene/dry-land';
import { createFantasmic, FANTASMIC_SECONDS, riverTime } from '../page/scene/fantasmic';
import { ACTS, raftAlong } from '../page/scene/fantasmic-acts';
import { MISTS } from '../page/scene/fantasmic-mist';
import { FANTASMIC_SCENES, SPRAYS } from '../page/scene/fantasmic-scenes';
import { buildFantasmic, riverAudience, riverJets } from '../page/scene/fantasmic-show';
import { createUniforms } from '../page/scene/materials';
import type { Now } from '../page/scene/night-show';
import {
    berthOf,
    createRideBoats,
    driftPlace,
    FLEETS,
    sailPlace,
    type Place,
} from '../page/scene/ride-boats';
import { RIVER_CLOSES, RIVER_OPENS } from '../page/scene/river-show';
import { momentOf } from '../page/scene/world-of-color-scenes';
import { playAt } from '../page/scene/world-of-color-water';
import { RESORT } from './map-fixture';

const MINUTE = 60_000;
const NINE = Date.parse('2026-12-28T21:00:00-08:00');
const listed = (at: number): Show => ({ name: 'Fantasmic!', park: 'dl', at, kind: 'show' });
const uniforms = createUniforms();
const jets = riverJets();
const dry = dryLand(RESORT);
const SHIPS = ['Mark Twain', 'Columbia'] as const;
const newPlace = (): Place => ({ at: new Vector3(), rotation: new Quaternion() });
const spot = ({ at }: Place) => `${at.x.toFixed(2)},${at.z.toFixed(2)}`;
function sail(ship: string, seconds: number): Place {
    const place = newPlace();
    expect(sailPlace(ship, seconds, place)).toBe(true);
    return place;
}
const times = Array.from(
    { length: (RIVER_OPENS - RIVER_CLOSES) / 5 + 1 },
    (_, i) => RIVER_CLOSES + i * 5,
);

describe('a night when a guest rides along on the big ships', () => {
    it('leaves out their casts and lights, and keeps the rest', () => {
        const show = buildFantasmic(RESORT, uniforms);
        const visible = (ships: boolean) => {
            show.move({
                ...{ seconds: 1300, gathered: 1, holidays: false, pace: 'live', quick: false },
                ...{ time: 0, ships },
            });
            const [, company, lights] = show.object.children;
            const count = (group?: Object3D) =>
                group?.children.filter((child) => child.visible).length ?? 0;
            return { cast: count(company), lights: count(lights) };
        };
        const [all, without] = [visible(true), visible(false)];
        expect(all.lights).toBeGreaterThan(0);
        expect(without.lights).toBe(0);
        expect(without.cast).toBeLessThan(all.cast);
    });
});

describe('the ships of Fantasmic!', () => {
    it.each(SHIPS)('start and finish at their own berth: %s', (ship) => {
        const fleet = FLEETS.find(({ name }) => name === ship);
        const berth = newPlace();
        if (fleet) berthOf(fleet, 0, berth);
        for (const seconds of [RIVER_CLOSES, RIVER_OPENS])
            expect(sail(ship, seconds).at.distanceTo(berth.at)).toBeLessThan(0.02);
    });

    it.each(SHIPS)('never jump, and keep to the water: %s', (ship) => {
        const places = times.map((seconds) => sail(ship, seconds));
        const steps = places.slice(1).map(({ at }, i) => at.distanceTo(places[i]?.at ?? at));
        expect(Math.max(...steps)).toBeLessThan(0.75);
        expect(places.filter(({ at }) => dry(at.x, at.z)).map(spot)).toEqual([]);
    });

    it('come no nearer to each other than they do on an ordinary day', () => {
        const near = times.filter(
            (seconds) =>
                sail('Columbia', seconds).at.distanceTo(sail('Mark Twain', seconds).at) < 1.75,
        );
        expect(near).toEqual([]);
    });

    it('pass the audience from their right to their left, one act apart', () => {
        expect(sail('Columbia', 560).at.x).toBeGreaterThan(sail('Columbia', 660).at.x + 2);
        expect(sail('Mark Twain', 1270).at.x).toBeGreaterThan(sail('Mark Twain', 1380).at.x + 2);
        for (const seconds of [60, 300, 850, 1000]) {
            expect(sail('Mark Twain', seconds).at.z).toBeLessThan(-38);
        }
    });

    it('keep clear of the fountains and the fire', () => {
        const [at, ahead, off] = [new Vector3(), new Vector3(), new Vector3()];
        const wet = jets.filter(({ kind }) => kind !== 'laser');
        const struck = SHIPS.flatMap((ship) =>
            times.filter((seconds) => {
                if (seconds < 0 || seconds > FANTASMIC_SECONDS) return false;
                const place = sail(ship, seconds);
                ahead.set(0, 0, 1).applyQuaternion(place.rotation);
                return wet.some(({ x, z }) => {
                    off.set(x, 0, z).sub(at.copy(place.at).setY(0));
                    const along = off.dot(ahead);
                    return (
                        Math.abs(along) < 1.5 && off.addScaledVector(ahead, -along).length() < 0.5
                    );
                });
            }),
        );
        expect(struck).toEqual([]);
    });

    it('are never where a picture hangs in the mist', () => {
        const screened = times.filter((seconds) => {
            const moment = seconds < 0 ? undefined : momentOf(FANTASMIC_SCENES, seconds);
            return moment && moment.scene.screen !== 'none';
        });
        const through = screened.filter((seconds) =>
            SHIPS.some((ship) => {
                const { at } = sail(ship, seconds);
                return MISTS.some(({ x, z }) => Math.hypot(at.x - x, at.z - z) < 1.5);
            }),
        );
        expect(screened.length).toBeGreaterThan(50);
        expect(through).toEqual([]);
    });

    it('give the river back to the ride afterwards', () => {
        const boats = createRideBoats(uniforms);
        const twain = boats.object.children.find(({ name }) => name === 'Mark Twain') as Mesh & {
            instanceMatrix: { array: ArrayLike<number> };
        };
        const matrix = () => Array.from(twain.instanceMatrix.array).map((n) => n.toFixed(3));
        boats.move(400);
        const riding = matrix();
        boats.stage(600);
        boats.move(400);
        expect(matrix()).not.toEqual(riding);
        boats.stage(undefined);
        boats.move(400);
        expect(matrix()).toEqual(riding);
    });
});

describe('the scenes of Fantasmic!', () => {
    it('run in order and are dark before they stop', () => {
        const starts = FANTASMIC_SCENES.map(({ from }) => from);
        expect(starts).toEqual(starts.toSorted((a, b) => a - b));
        const end = momentOf(FANTASMIC_SCENES, FANTASMIC_SECONDS - 1);
        expect(end?.scene.lit).toBe(0);
        for (const jet of jets) expect(end && playAt(end, jet, 1499).height).toBe(0);
    });

    it('never make a fountain jump, even from one scene to the next', () => {
        const heights = (seconds: number) => {
            const moment = momentOf(FANTASMIC_SCENES, seconds);
            return jets.map((jet) => (moment ? playAt(moment, jet, seconds).height : 0));
        };
        for (const { from } of FANTASMIC_SCENES)
            for (let at = from - 0.5; at < from + 3.5; at += 0.1) {
                const [now, next] = [heights(at), heights(at + 0.1)];
                expect(Math.max(...now.map((h, i) => Math.abs((next[i] ?? 0) - h)))).toBeLessThan(
                    1,
                );
            }
    });

    it('stand their fountains in the river and their audience on the bank', () => {
        expect(jets.filter(({ kind, x, z }) => kind !== 'laser' && dry(x, z))).toEqual([]);
        const guests = riverAudience(RESORT);
        expect(guests.length).toBeGreaterThan(400);
        expect(guests.filter(({ x, z }) => !dry(x, z))).toEqual([]);
        const middle = guests.reduce((sum, { z }) => sum + z, 0) / guests.length;
        expect(middle).toBeLessThan(-25.8);
    });

    it('float their rafts past the whole stage within the time they have', () => {
        const place = newPlace();
        for (const { raft, from, to } of ACTS) {
            if (raft === undefined || raft > 2) continue;
            driftPlace(raftAlong(from, raft, to), place);
            expect(place.at.x).toBeLessThan(-20.5);
        }
    });

    it('have every act and spark over by the end', () => {
        const last = [...ACTS.filter(({ to }) => to < Infinity), ...SPRAYS];
        expect(Math.max(...last.map(({ to }) => to))).toBeLessThanOrEqual(FANTASMIC_SECONDS);
    });
});

describe('when Fantasmic! is on', () => {
    const show = buildFantasmic(RESORT, uniforms);
    const now = (change: Partial<Now>): Now => ({
        ...{ seconds: 0, gathered: 1, holidays: false, pace: 'live', quick: false, time: 0 },
        ships: true,
        ...change,
    });
    const shown = () => {
        const names: string[] = [];
        show.object.traverseVisible(({ name }: Object3D) => void (name && names.push(name)));
        return names;
    };

    it('brings each act on in its turn', () => {
        for (const [seconds, name] of [
            [60, 'Mickey'],
            [270, 'snake'],
            [600, 'pirates'],
            [860, 'mermaid'],
            [1180, 'fairy'],
            [1320, 'finale'],
        ] as const) {
            show.move(now({ seconds }));
            expect(shown()).toContain(name);
        }
        show.move(now({ seconds: 1499 }));
        expect(shown()).not.toContain('sorcerer');
    });

    it('shows every act of a scene that stands still where motion is reduced', () => {
        for (const [seconds, names] of [
            [260, ['snake', 'neon raft']],
            [850, ['beauty', 'mermaid', 'lanterns']],
            [1420, ['sorcerer', 'sparks']],
        ] as const) {
            show.move(now({ seconds, pace: 'still' }));
            expect(shown()).toEqual(expect.arrayContaining([...names]));
        }
        const lit = show.object.getObjectByName('sparks') as Mesh<never, ShaderMaterial>;
        const spots = lit.material.uniforms.spots?.value as readonly { w: number }[];
        expect(spots.filter(({ w }) => w > 0).length).toBeGreaterThan(3);
    });

    it('lets each cast fade from view, and flattens nothing to a sheet', () => {
        const sizeOf = (name: string, seconds: number) => {
            show.move(now({ seconds }));
            return show.object.getObjectByName(name)?.scale.y ?? 0;
        };
        for (const [name, end] of [
            ['pirates', 720],
            ['finale', 1430],
        ] as const) {
            expect(sizeOf(name, end - 5)).toBeCloseTo(1);
            expect(sizeOf(name, end - 0.3)).toBeLessThan(0.3);
        }
        for (let seconds = -70; seconds < 1500; seconds += 0.5) {
            show.move(now({ seconds }));
            show.object.traverseVisible(({ scale }) => {
                expect(Math.min(scale.x, scale.y, scale.z)).toBeGreaterThan(0);
            });
        }
    });

    it('holds one picture while time is hurried past', () => {
        const pictures = [100, 600, 860, 1320].map((seconds) => {
            show.move(now({ seconds, pace: 'held', time: seconds }));
            const wash = show.object.getObjectByName('mill colours') as Mesh<never, ShaderMaterial>;
            return JSON.stringify([shown(), wash.material.uniforms.colours?.value]);
        });
        expect(new Set(pictures).size).toBe(1);
    });

    it('stays small enough to draw quickly', () => {
        for (const seconds of [60, 270, 600, 860, 1320]) {
            show.move(now({ seconds }));
            let draws = 0;
            show.object.traverseVisible((part) => void ('geometry' in part && draws++));
            expect(draws).toBeLessThan(30);
        }
    });

    it('is fetched only once guests gather, and clears the river before that', async () => {
        const load = vi.fn(async () => buildFantasmic);
        const { move, object, stop } = createFantasmic(RESORT, uniforms, undefined, load);
        const shows = [listed(NINE)];
        move(shows, NINE - 40 * MINUTE, false, 'live');
        expect(load).not.toHaveBeenCalled();
        expect(object.visible).toBe(false);
        move(shows, NINE - 20 * MINUTE, false, 'live');
        expect(load).toHaveBeenCalledOnce();
        expect(riverTime(shows, NINE - 24 * MINUTE)).toBe(-1440);
        expect(riverTime(shows, NINE - 26 * MINUTE)).toBeUndefined();
        stop();
    });
});
