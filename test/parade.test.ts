import {
    Box3,
    DoubleSide,
    InstancedMesh,
    Line3,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    Object3D,
    ShaderMaterial,
    Vector3,
} from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import type { Show } from '../shared/contract';
import { createBridges } from '../page/scene/bridges';
import { buildingMesh } from '../page/scene/building-mesh';
import { buildingParts } from '../page/scene/buildings';
import { dressForHalloween } from '../page/scene/decor/halloween';
import { dressForWinter } from '../page/scene/decor/winter';
import { CROWD_VERTEX } from '../page/scene/crowd';
import { clearWalks } from '../page/scene/crowd-plan';
import { createLandmarks } from '../page/scene/landmarks';
import { KEEPS_OFF, NARROWS, noStretches, ropeOff, STRETCHES } from '../page/scene/make-way';
import { createUniforms } from '../page/scene/materials';
import { createParades, loadParade } from '../page/scene/parade';
import type { Cast } from '../page/scene/parade-cast';
import {
    lastsMs,
    lingerAt,
    paradesAt,
    PROGRAMMES,
    streetIsClosed,
    type ParadeName,
    type Programme,
} from '../page/scene/parade-route';
import { createProps } from '../page/scene/props';
import { createRandom } from '../page/scene/random';
import { createTracks } from '../page/scene/tracks';
import { toGeometry } from '../page/scene/triangle-list';
import { RESORT } from './map-fixture';
import { plantedOnPage } from './page-planting';
import { insideAny, sceneryOf, strikes, type Scenery } from './sweep';

const uniforms = createUniforms();
const MINUTE = 60_000;
const FIRST = Date.parse('2026-12-27T15:15:00-08:00');
const SECOND = Date.parse('2026-12-27T17:30:00-08:00');
const PARTY = Date.parse('2026-12-27T14:30:00-08:00');
const parade = (at: number): Show => ({
    name: 'A Christmas Fantasy Parade',
    park: 'dl',
    at,
    kind: 'parade',
});
const party: Show = { name: '¡Viva Navidad!', park: 'dca', at: PARTY, kind: 'parade' };
const shows = [party, parade(FIRST), parade(SECOND)];

describe('the parades', () => {
    it('keep to the times that the park gives', () => {
        expect(paradesAt(shows, FIRST - 1)).toEqual([]);
        expect(paradesAt(shows, FIRST + MINUTE)).toHaveLength(1);
        expect(paradesAt(shows, FIRST + 60 * MINUTE)).toEqual([]);
        expect(paradesAt([], FIRST + MINUTE)).toEqual([]);
    });

    it('stay near the middle of their way while a whole day flies by', () => {
        const long = PROGRAMMES.find(({ name }) => name === 'christmas');
        const half = (long ? lastsMs(long) : 0) / 2;
        expect(lingerAt(shows, FIRST + half, 0.01)).toBe(FIRST + half);
        expect(lingerAt(shows, FIRST + 1, 0.01)).toBeCloseTo(FIRST + half * 0.99 + 0.01, 0);
        expect(lingerAt(shows, FIRST - MINUTE, 0.01)).toBe(FIRST - MINUTE);
    });

    it('go down the park first, and back up it the second time that day', () => {
        expect(paradesAt(shows, FIRST + MINUTE)[0]?.back).toBe(false);
        expect(paradesAt(shows, SECOND + MINUTE)[0]?.back).toBe(true);
        const yesterday = [parade(FIRST - 24 * 60 * MINUTE), ...shows];
        expect(paradesAt(yesterday, FIRST + MINUTE)[0]?.back).toBe(false);
    });

    it('reach the far end in half an hour, and are all gone within the hour', () => {
        const [running] = paradesAt(shows, FIRST + 30 * MINUTE);
        expect(running?.head).toBeCloseTo(running?.programme.curve.getLength() ?? 0, 1);
        for (const programme of PROGRAMMES) expect(lastsMs(programme)).toBeLessThan(60 * MINUTE);
    });

    it('stop in front of the crowd at the street party', () => {
        const head = (minutes: number) => paradesAt([party], PARTY + minutes * MINUTE)[0]?.head;
        expect(head(4)).toBeCloseTo(head(8) ?? 0);
        expect(head(1)).toBeLessThan(head(2) ?? 0);
    });

    it('clear the Main Street vehicles away beforehand', () => {
        expect(streetIsClosed(shows, FIRST - 30 * MINUTE)).toBe(false);
        expect(streetIsClosed(shows, FIRST - 10 * MINUTE)).toBe(true);
        expect(streetIsClosed([party], PARTY + MINUTE)).toBe(false);
    });
});

// What the resort wears when each parade comes out, which it must not run into.
const DRESSED: Readonly<Record<ParadeName, 'winter' | 'halloween' | 'plain'>> = {
    christmas: 'winter',
    navidad: 'winter',
    magic: 'plain',
    mulan: 'plain',
    frightful: 'halloween',
};

describe('the floats and performers', () => {
    const casts = new Map<Programme, Cast>();
    const scenery = new Map<string, readonly Scenery[]>();
    beforeAll(async () => {
        for (const programme of PROGRAMMES)
            casts.set(programme, (await loadParade(programme))(RESORT, uniforms));
        const mapped = new Mesh(
            toGeometry(buildingMesh(RESORT, createRandom(3))),
            new MeshBasicMaterial({ side: DoubleSide }),
        );
        const solid = [
            ...buildingParts(RESORT, uniforms, createRandom(3)).map((build) => build()),
            createLandmarks(RESORT, uniforms).solid,
            createProps(RESORT, uniforms),
            mapped,
            createBridges(RESORT, uniforms),
            createTracks(RESORT, uniforms).object,
        ];
        const near = (x: number, z: number) =>
            (x > -5 && x < 18 && z > -62 && z < -10) || (x > -28 && x < 18 && z > 14 && z < 38);
        const always = sceneryOf(
            ...solid,
            ...plantedOnPage(RESORT, false, near),
            ...plantedOnPage(RESORT, true, near),
        );
        const site = { map: RESORT, uniforms, sources: solid };
        scenery.set('plain', [always]);
        scenery.set('winter', [always, sceneryOf(await dressForWinter(site))]);
        scenery.set('halloween', [always, sceneryOf(dressForHalloween(site))]);
    }, 60_000);

    it('pass through nothing that is drawn, in either direction', () => {
        const struck = new Set<string>();
        for (const [programme, { object, move }] of casts) {
            const way = programme.curve.getLength();
            const inTheWay = scenery.get(DRESSED[programme.name]) ?? [];
            // A step of about the width of a float
            for (let head = 0; head < way + programme.long; head += 0.35) {
                for (const back of programme.alternates ? [false, true] : [false]) {
                    move({ programme, head, back, closed: 1 }, 0);
                    for (const float of object.children) {
                        if (!(float.type === 'Group') || !float.visible) continue;
                        if (float.scale.x < 0.6) continue;
                        const turn = float.quaternion.clone();
                        const at = float.position.clone();
                        const box = boxes.get(float) ?? boxOf(float);
                        boxes.set(float, box);
                        const size = box.getSize(new Vector3()).multiplyScalar(float.scale.x);
                        const middle = box.getCenter(new Vector3()).multiplyScalar(float.scale.x);
                        // Clear of the rails and kerbs that lie on the road
                        size.y -= 0.06;
                        middle.y += 0.03;
                        at.add(middle.applyQuaternion(turn));
                        if (inTheWay.some((each) => strikes(each, at, turn, size)))
                            struck.add(`${float.name} ${at.x.toFixed(1)},${at.z.toFixed(1)}`);
                    }
                }
            }
        }
        expect([...struck]).toEqual([]);
    }, 60_000);

    it('cross water only by its bridge', () => {
        const wet = insideAny(RESORT.water.map(({ outline }) => outline));
        const decks = insideAny(RESORT.bridges.map(({ outline }) => outline));
        for (const { curve } of PROGRAMMES) {
            const drowned = curve
                .getSpacedPoints(400)
                .filter(({ x, z }) => wet(x, z) && !decks(x, z))
                .map(({ x, z }) => `${x.toFixed(1)},${z.toFixed(1)}`);
            expect(drowned).toEqual([]);
        }
    });

    it('keep to the paving, but for one narrow verge by the moat', () => {
        const planted = insideAny(RESORT.green.map(({ outline }) => outline));
        for (const { curve } of PROGRAMMES) {
            const strayed = curve
                .getSpacedPoints(Math.round(curve.getLength() * 10))
                .filter(({ x, z }) => planted(x, z));
            expect(strayed.length).toBeLessThan(6);
            expect(strayed.filter(({ z }) => z < -37.3 || z > -36.6)).toEqual([]);
        }
    });

    it('are light enough for a small screen', () => {
        for (const { object } of casts.values()) {
            let [triangles, draws] = [0, 0];
            object.traverse((part) => {
                if (!(part instanceof Mesh)) return;
                const copies = part instanceof InstancedMesh ? part.count : 1;
                triangles += ((part.geometry.index?.count ?? 0) / 3) * copies;
                draws++;
            });
            expect(triangles).toBeLessThan(60_000);
            expect(draws).toBeLessThan(26);
        }
    });

    it('have people watching all along the way, but not in the middle of it', () => {
        for (const [{ curve }, { object }] of casts) {
            const watchers = object.getObjectByName('watchers');
            const places = watchers && 'geometry' in watchers ? watchers.geometry : undefined;
            const position = (places as Mesh['geometry']).getAttribute('position');
            expect(position.count).toBeGreaterThan(curve.getLength() * 8);
            const way = curve.getSpacedPoints(300);
            for (let i = 0; i < position.count; i++) {
                const at = new Vector3(position.getX(i), 0, position.getZ(i));
                expect(Math.min(...way.map((p) => p.distanceTo(at)))).toBeGreaterThan(0.3);
            }
        }
    });

    const CASES = PROGRAMMES.flatMap((programme) =>
        (programme.alternates ? [false, true] : [false]).map((back) => ({
            name: `${programme.name}${back ? ' on its way back' : ''}`,
            programme,
            back,
        })),
    );
    const castOf = (programme: Programme) => casts.get(programme) ?? raise('no such cast');
    const raise = (what: string): never => {
        throw new Error(what);
    };

    it.each(CASES)('face the way they go: $name', ({ programme, back }) => {
        const { object, move } = castOf(programme);
        const halfway = programme.curve.getLength() / 2;
        const placesAt = (head: number) => {
            move({ programme, head, back, closed: 1 }, 0);
            return object.children.flatMap((part) => {
                if (part instanceof InstancedMesh) {
                    const matrix = new Matrix4();
                    part.getMatrixAt(0, matrix);
                    const ahead = new Vector3(0, 0, 1).transformDirection(matrix);
                    return [{ at: new Vector3().setFromMatrixPosition(matrix), ahead }];
                }
                if (part.type !== 'Group') return [];
                const ahead = new Vector3(0, 0, 1).applyQuaternion(part.quaternion);
                return [{ at: part.position.clone(), ahead }];
            });
        };
        const [before, after] = [placesAt(halfway), placesAt(halfway + 0.1)];
        const going = before.flatMap(({ at, ahead }, i) => {
            const moved = after[i]?.at.clone().sub(at).setY(0);
            return moved && moved.length() > 0.05 ? [moved.normalize().dot(ahead)] : [];
        });
        expect(going.length).toBeGreaterThan(2);
        expect(Math.min(...going)).toBeGreaterThan(0.7);
    });

    it('set out from the small world, and from Town Square on the way back', () => {
        const christmas = PROGRAMMES.find(({ alternates }) => alternates) ?? raise('no parade');
        const { object, move } = castOf(christmas);
        const first = (back: boolean) => {
            move({ programme: christmas, head: 3, back, closed: 1 }, 0);
            return object.getObjectByName('opening')?.position.z;
        };
        expect(first(false)).toBeLessThan(-50);
        expect(first(true)).toBeGreaterThan(-25);
    });

    it.each(CASES)('are roped off and watched all along: $name', ({ programme, back }) => {
        const { object, move } = castOf(programme);
        const way = programme.curve.getLength();
        for (const share of [0.3, 0.5, 0.8]) {
            const running = { programme, head: way * share, back, closed: 1 };
            move(running, 0);
            const rope = { stretches: noStretches(), ropes: new Vector3() };
            ropeOff(rope, [running]);
            const lines = rope.stretches.map(
                ({ x, y, z, w }) => new Line3(new Vector3(x, 0, y), new Vector3(z, 0, w)),
            );
            const floats = object.children.filter((part) => part.type === 'Group' && part.visible);
            expect(floats.length).toBeGreaterThan(0);
            const watchers = object.getObjectByName('watchers');
            const material = watchers && 'material' in watchers ? watchers.material : undefined;
            const [from, to] = (material as ShaderMaterial).uniforms.watched?.value as number[];
            for (const { position } of floats) {
                const at = position.clone().setY(0);
                const gaps = lines.map((line) =>
                    line.closestPointToPoint(at, true, new Vector3()).distanceTo(at),
                );
                expect(Math.min(...gaps)).toBeLessThan(0.1);
                const spots = programme.curve.getSpacedPoints(400);
                const nearest = spots.reduce(
                    (best, spot, i) =>
                        spot.distanceTo(at) < (spots[best]?.distanceTo(at) ?? Infinity) ? i : best,
                    0,
                );
                const along = (nearest / 400) * way;
                expect(along).toBeGreaterThan((from ?? 0) - 0.3);
                expect(along).toBeLessThan((to ?? 0) + 0.5);
            }
        }
    });

    const boxes = new Map<Object3D, Box3>();
    function boxOf(float: Object3D): Box3 {
        const box = new Box3();
        for (const part of float.children)
            if (part instanceof Mesh) {
                part.geometry.computeBoundingBox();
                if (part.geometry.boundingBox) box.union(part.geometry.boundingBox);
            }
        return box;
    }
});

describe('the guests in the way', () => {
    it('are moved off it by the crowd’s own shader', () => {
        expect(CROWD_VERTEX).toContain('makeWay(aside.xy)');
    });

    it('move aside over a minute, and not all at once', () => {
        const closedAt = (at: number) => paradesAt(shows, at, MINUTE)[0]?.closed ?? 0;
        const all = Array.from({ length: 121 }, (_, i) => closedAt(FIRST - 80_000 + i * 1000));
        expect(all[0]).toBe(0);
        expect(Math.max(...all)).toBe(1);
        all.slice(1).forEach((closed, i) =>
            expect(Math.abs(closed - (all[i] ?? 0))).toBeLessThan(0.02),
        );
        const end = FIRST + Math.max(...PROGRAMMES.map(lastsMs));
        expect(closedAt(end + MINUTE / 2)).toBeCloseTo(0.5, 1);
    });

    it('are kept off every bend, with pieces to spare when both parades are out', () => {
        const rope = { stretches: noStretches(), ropes: new Vector3() };
        // One in each park, of those that come out in the same season
        const pairs = PROGRAMMES.flatMap((one) =>
            PROGRAMMES.filter(
                (other) =>
                    other !== one &&
                    DRESSED[other.name] === DRESSED[one.name] &&
                    one.alternates &&
                    !other.alternates,
            ).map((other) => [one, other]),
        );
        expect(pairs).toHaveLength(2);
        for (const pair of pairs) {
            const both = pair.map((programme) => ({
                programme,
                head: programme.curve.getLength() * 0.7,
                back: false,
                closed: 1,
            }));
            const whole = pair.reduce(
                (sum, { curve, long }) => sum + Math.min(curve.getLength(), long + 1.4),
                0,
            );
            expect(whole / 0.75 + 2).toBeLessThan(STRETCHES);
            ropeOff(rope, both);
            expect(rope.stretches.at(-1)?.y).toBe(9999);
            expect(rope.ropes.y).toBe(KEEPS_OFF);
            expect(rope.ropes.z).toBe(KEEPS_OFF);
        }
    });

    it('end up somewhere they can stand, or leave', () => {
        const clear = clearWalks(RESORT);
        const lost: string[] = [];
        for (const { curve } of PROGRAMMES) {
            const count = Math.round(curve.getLength() * 6);
            for (let i = 0; i <= count; i++) {
                const [at, ahead] = [curve.getPointAt(i / count), curve.getTangentAt(i / count)];
                for (const side of [-1, 1]) {
                    const spot = (out: number) =>
                        [at.x + ahead.z * out * side, at.z - ahead.x * out * side] as const;
                    const [stood, moved] = [spot(0.2), spot(KEEPS_OFF)];
                    if (!clear(stood, stood) || clear(moved, moved)) continue;
                    const leaves = NARROWS.some(
                        ([x, z, r]) => Math.hypot(stood[0] - x, stood[1] - z) < r * 0.85,
                    );
                    if (!leaves) lost.push(moved.map((n) => n.toFixed(1)).join(','));
                }
            }
        }
        expect(lost).toEqual([]);
    });
});

describe('fetching the parade', () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve));

    it('waits until there is one, and asks once', async () => {
        const load = vi.fn(loadParade);
        const { object, move } = createParades(RESORT, uniforms, undefined, load);
        const stretches = uniforms.stretches.value;
        move(shows, FIRST - MINUTE, 0);
        expect(load).not.toHaveBeenCalled();
        move(shows, FIRST + 10 * MINUTE, 0);
        move(shows, FIRST + 10 * MINUTE, 0);
        await settle();
        expect(load).toHaveBeenCalledOnce();
        move(shows, FIRST + 10 * MINUTE, 0);
        expect(object.children).toHaveLength(1);
        expect(object.children[0]?.visible).toBe(true);
        expect(stretches.some(({ y }) => y < 9000)).toBe(true);
        move(shows, FIRST + 80 * MINUTE, 0);
        expect(object.children[0]?.visible).toBe(false);
        expect(stretches.some(({ y }) => y < 9000)).toBe(false);
    });

    it('asks again a minute after a download that failed', async () => {
        const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const now = vi.spyOn(performance, 'now').mockReturnValue(0);
        const load = vi.fn(async () => Promise.reject(new Error('offline')));
        const { move } = createParades(RESORT, uniforms, undefined, load);
        const during = FIRST + 10 * MINUTE;
        move(shows, during, 0);
        await settle();
        move(shows, during, 0);
        expect(load).toHaveBeenCalledTimes(1);
        now.mockReturnValue(61_000);
        move(shows, during, 0);
        expect(load).toHaveBeenCalledTimes(2);
        await settle();
        now.mockRestore();
        warned.mockRestore();
    });

    it('builds nothing once the park has gone', async () => {
        const { object, move, stop } = createParades(RESORT, uniforms, undefined, loadParade);
        move(shows, FIRST + MINUTE, 0);
        stop();
        await settle();
        move(shows, FIRST + MINUTE, 0);
        expect(object.children).toHaveLength(0);
    });
});
