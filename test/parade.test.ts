import { Box3, DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import type { Show } from '../shared/contract';
import { createBridges } from '../page/scene/bridges';
import { buildingMesh } from '../page/scene/building-mesh';
import { buildingParts } from '../page/scene/buildings';
import { dressForWinter } from '../page/scene/decor/winter';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { createParades } from '../page/scene/parade';
import { buildCast, type Cast } from '../page/scene/parade-cast';
import {
    lastsMs,
    paradesAt,
    PROGRAMMES,
    streetIsClosed,
    type Programme,
} from '../page/scene/parade-route';
import { createProps } from '../page/scene/props';
import { createRandom } from '../page/scene/random';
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

describe('the floats and performers', () => {
    const casts = new Map<Programme, Cast>();
    let scenery: Scenery = new Map();
    beforeAll(async () => {
        for (const programme of PROGRAMMES)
            casts.set(programme, buildCast(programme, RESORT, uniforms));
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
        ];
        const near = (x: number, z: number) =>
            (x > -5 && x < 18 && z > -62 && z < -10) || (x > -27 && x < -13 && z > 32 && z < 38);
        scenery = sceneryOf(
            ...solid,
            await dressForWinter({ map: RESORT, uniforms, sources: solid }),
            ...plantedOnPage(RESORT, false, near),
            ...plantedOnPage(RESORT, true, near),
        );
    }, 60_000);

    it('pass through nothing that is drawn, in either direction', () => {
        const struck = new Set<string>();
        for (const [programme, { object, move }] of casts) {
            const way = programme.curve.getLength();
            // A step of about the width of a float
            for (let head = 0; head < way + programme.long; head += 0.35) {
                for (const back of programme.alternates ? [false, true] : [false]) {
                    move({ programme, head, back }, 0);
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
                        if (strikes(scenery, at, turn, size))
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

describe('fetching the parade', () => {
    const settle = () => new Promise((resolve) => setTimeout(resolve));

    it('waits until there is one, and asks once', async () => {
        const load = vi.fn(async () => buildCast);
        const { object, stretches, move } = createParades(RESORT, uniforms, undefined, load);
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

    it('builds nothing once the park has gone', async () => {
        const { object, move, stop } = createParades(
            RESORT,
            uniforms,
            undefined,
            async () => buildCast,
        );
        move(shows, FIRST + MINUTE, 0);
        stop();
        await settle();
        move(shows, FIRST + MINUTE, 0);
        expect(object.children).toHaveLength(0);
    });
});
