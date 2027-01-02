import { Mesh, Object3D, Points, Scene, Texture, Vector2, Vector3 } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { buildingParts } from '../page/scene/buildings';
import { PLANTER } from '../page/scene/buena-furniture';
import { dressForHalloween } from '../page/scene/decor/halloween';
import { entranceHeads } from '../page/scene/decor/halloween-lands';
import { BULBS_FOR, PICTURES_FOR, screenAt } from '../page/scene/decor/projections';
import { dressForLunarNewYear, POLES, STALLS } from '../page/scene/decor/lunar-new-year';
import { dressSmallWorld } from '../page/scene/decor/small-world';
import { createSnowfall } from '../page/scene/decor/snowfall';
import { dressForWinter } from '../page/scene/decor/winter';
import { createLampDress, hauntedLamplight } from '../page/scene/lamp-dress';
import { planLamplight } from '../page/scene/lamplight';
import { createLandmarks } from '../page/scene/landmarks';
import { createUniforms } from '../page/scene/materials';
import { PROGRAMMES } from '../page/scene/parade-route';
import { createRandom } from '../page/scene/random';
import { buildFleet } from '../page/scene/street-fleet';
import { createStreetVehicles } from '../page/scene/street-vehicles';
import { createXray } from '../page/scene/xray';
import { createZones } from '../page/scene/zones';
import { walkers } from '../page/scene/crowd-plan';
import { RESORT } from './map-fixture';
import { firstHit, sceneryOf, strikes } from './sweep';

const uniforms = createUniforms();

describe('the light show on the small world', () => {
    it('takes turns with the bulbs, and fades between them', () => {
        expect(screenAt(5)).toBe(0);
        expect(screenAt(BULBS_FOR + 0.75)).toBeCloseTo(0.5);
        expect(screenAt(BULBS_FOR + PICTURES_FOR / 2)).toBe(1);
        expect(screenAt(BULBS_FOR + PICTURES_FOR + 5)).toBe(0);
    });

    it('dims only the bulbs of its own wall', () => {
        const outfit = dressSmallWorld({ map: RESORT, uniforms, sources: [] });
        const picture = outfit.getObjectByName('projections');
        const bulbs = outfit.children.flatMap((part) => (part instanceof Points ? [part] : []));
        const level = () => bulbs[0]?.material.uniforms.lamps.value;
        const draw = (seconds: number) => {
            uniforms.time.value = seconds;
            // Drawing is all that calls it, and nothing here can draw
            Reflect.apply(picture?.onBeforeRender ?? (() => undefined), picture, []);
        };
        draw(5);
        expect(level()).toBe(1);
        draw(BULBS_FOR + PICTURES_FOR / 2);
        expect(level()).toBeLessThan(0.2);
        expect(uniforms.lamps.value).toBe(1);
        uniforms.time.value = 0;
    });
});

describe('snow on winter evenings', () => {
    it('falls over the street, the castle and the small world, with few enough flakes', () => {
        const { array, count } = createSnowfall(uniforms).geometry.getAttribute('position');
        expect(count).toBeLessThan(2000);
        const over = (west: number, east: number, north: number, south: number) =>
            Array.from({ length: count }, (_, i) => [
                array[i * 3] ?? 0,
                array[i * 3 + 2] ?? 0,
            ]).filter(([x = 0, z = 0]) => x > west && x < east && z > north && z < south).length;
        expect(over(-1, 2, -28, -12)).toBeGreaterThan(200);
        expect(over(-4, 5, -43, -34)).toBeGreaterThan(200);
        expect(over(6, 16, -61, -55)).toBeGreaterThan(200);
    });
});

describe('coloured lamps at Halloween', () => {
    const plan = planLamplight(RESORT, createZones(RESORT));

    it('change Cars Land and the tower, and leave every other land alone', () => {
        const spooky = hauntedLamplight(plan);
        expect(spooky.pools).toHaveLength(plan.pools.length);
        const changed = spooky.pools.filter(({ colour }, i) => colour !== plan.pools[i]?.colour);
        expect(changed.length).toBeGreaterThan(20);
        expect(changed.every(({ z }) => z > 20)).toBe(true);
        expect(new Set(changed.map(({ colour }) => colour)).size).toBeGreaterThan(3);
    });

    it('are painted once, and put away when the season ends', () => {
        const own = createUniforms();
        const usual = own.lampMap.value;
        const coloured = new Texture();
        const paint = vi.fn(() => coloured);
        const dress = createLampDress(RESORT, own, paint);
        dress.wear('winter');
        expect(paint).not.toHaveBeenCalled();
        dress.wear('halloween');
        expect(own.lampMap.value).toBe(coloured);
        dress.wear(undefined);
        expect(own.lampMap.value).toBe(usual);
        dress.wear('halloween');
        expect(paint).toHaveBeenCalledOnce();
        const freed = vi.spyOn(coloured, 'dispose');
        dress.dispose();
        expect(freed).toHaveBeenCalledOnce();
        expect(own.lampMap.value).toBe(usual);
    });
});

describe('trimmings on the Main Street vehicles', () => {
    it('are worn in winter only, whichever comes first, the season or the vehicles', async () => {
        const fleet = buildFleet(uniforms);
        const { move, wear } = createStreetVehicles(uniforms, undefined, async () => () => fleet);
        const shown = () => fleet.trimmings.filter(({ visible }) => visible).length;
        wear('winter');
        move(0, 1, true);
        await new Promise((resolve) => setTimeout(resolve));
        expect(fleet.trimmings).toHaveLength(2);
        expect(shown()).toBe(2);
        wear(undefined);
        expect(shown()).toBe(0);
        wear('winter');
        expect(shown()).toBe(2);
    });

    it('stay away if the season ends while the park is drawn as lines', async () => {
        const fleet = buildFleet(uniforms);
        const vehicles = createStreetVehicles(uniforms, undefined, async () => () => fleet);
        vehicles.wear('winter');
        vehicles.move(0, 1, true);
        await new Promise((resolve) => setTimeout(resolve));
        const xray = createXray(new Scene().add(vehicles.object));
        xray.set(true);
        vehicles.wear(undefined);
        xray.set(false);
        expect(fleet.trimmings.some(({ visible }) => visible)).toBe(false);
    });
});

describe('what the seasons add to the lands', () => {
    const built = new Map<string, Object3D>();
    let sources: Object3D[] = [];
    beforeAll(async () => {
        sources = [
            ...buildingParts(RESORT, uniforms, createRandom(7)).map((build) => build()),
            createLandmarks(RESORT, uniforms).solid,
        ];
        const site = { map: RESORT, uniforms, sources };
        built.set('winter', await dressForWinter(site));
        built.set('halloween', dressForHalloween(site));
        built.set('lunar new year', dressForLunarNewYear(site));
    }, 30_000);

    it('leaves room for guests to walk', () => {
        const people = [13, 1, 2].flatMap((seed) => walkers(RESORT, createRandom(seed), 6000));
        for (const [name, outfit] of built) {
            const solid: Object3D[] = [];
            outfit.traverse((part) => {
                if (part instanceof Mesh) solid.push(part);
            });
            const scenery = sceneryOf(...solid);
            const struck = new Set<string>();
            for (const { from, to } of people) {
                const long = new Vector2(...from).distanceTo(new Vector2(...to));
                const ahead = new Vector3(to[0] - from[0], 0, to[1] - from[1]);
                if (long < 0.05) continue;
                for (let along = 0; along <= long; along += 0.15) {
                    const at = new Vector3(from[0], 0.12, from[1]).addScaledVector(
                        ahead,
                        along / long,
                    );
                    if (strikes(scenery, at, ahead, new Vector3(0.03, 0.12, 0.03)))
                        struck.add(`${at.x.toFixed(1)},${at.z.toFixed(1)}`);
                }
            }
            expect([...struck], name).toEqual([]);
        }
    }, 30_000);

    it('keeps the stalls and banners of Lunar New Year out of the way of the parades', () => {
        const spots = [...STALLS.map(({ x, z }) => [x, z] as const), ...POLES];
        const near = spots.filter(([x, z]) =>
            PROGRAMMES.some(({ curve }) =>
                curve.getSpacedPoints(300).some((at) => Math.hypot(at.x - x, at.z - z) < 0.45),
            ),
        );
        expect(near).toEqual([]);
    });

    it('puts a pumpkin on each of the four turnstile roofs, and not in the air', () => {
        const roofs = sceneryOf(...sources);
        const heads = entranceHeads(sources);
        expect(heads).toHaveLength(4);
        for (const [x, y, z] of heads) {
            const from = new Vector3(x, y + 0.1, z);
            const roof = firstHit(roofs, from, new Vector3(0, -1, 0), 1);
            expect(Math.abs((roof?.y ?? 9) - y)).toBeLessThan(0.05);
            const others = heads.filter((head) => head[0] !== x);
            for (const [ox, , oz] of others)
                expect(Math.hypot(ox - x, oz - z)).toBeGreaterThan(1.5);
        }
    });

    it("covers the storytellers' statue with the horseman's mound", () => {
        const { x, z } = PLANTER;
        const mound = sceneryOf(built.get('halloween') ?? new Object3D());
        const from = new Vector3(x, 0.45, z);
        expect(firstHit(mound, from, new Vector3(0, -1, 0), 0.07)).toBeDefined();
    });
});
