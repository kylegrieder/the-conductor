import {
    Group,
    Mesh,
    Path,
    PlaneGeometry,
    Scene,
    Shape,
    ShapeGeometry,
    type Object3D,
} from 'three';

import { lateLight } from '../scene/late-light';
import { createLighting } from '../scene/lighting';
import { createUniforms, litMaterial, type Uniforms } from '../scene/materials';
import { points } from '../scene/outline';
import type { LevelSettings } from '../scene/quality';
import { releaseCopies } from '../scene/release-copies';
import { createWater, type WaterBody } from '../scene/water';
import { createBoats } from './boats';
import { createFantasyland } from './fantasyland';
import { createFrontierland } from './frontierland';
import { createGroves } from './groves';
import { createGuests } from './guests';
import { crowdAt } from './last-day';
import { createOldLamps, poolsOf } from './lamps';
import { createOldMainStreet } from './main-street';
import type { OldPark, OldWaterKind } from './old-park';
import { createOutside } from './outside';
import { EARTH, paintOldGround, paintOldLamps, paintOldShade } from './paint';
import { createRailroad } from './railroad';
import { createSigns } from './signs';
import { createTomorrowland } from './tomorrowland';
import { createTrees, oldTrees } from './trees';

// As far as the ground's painting reaches at its full strength.
const INNER = { x0: -51.2, x1: 35.2, z0: -76.5, z1: 58.5 } as const;
const HORIZON = 520;
// The park and the lot before it went dark together.
const PARK_AND_LOT = [-45, -82, 31, -82, 31, 61, -45, 61];

const TINTS: Readonly<Record<OldWaterKind, WaterBody['tint']>> = {
    river: { r: 0.05, g: 0.045, b: 0.016 },
    jungle: { r: 0.045, g: 0.045, b: 0.016 },
    moat: { r: 0.06, g: 0.09, b: 0.055 },
    canal: { r: 0.06, g: 0.1, b: 0.075 },
    lagoon: { r: 0.03, g: 0.12, b: 0.13 },
    pond: { r: 0.03, g: 0.12, b: 0.13 },
};

function createGround(park: OldPark, uniforms: Uniforms): Object3D {
    const { x0, x1, z0, z1 } = INNER;
    const inner = new Mesh(
        new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2),
        litMaterial(uniforms, { surface: 'ground' }),
    );
    inner.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const land = new Shape().absarc(0, 0, HORIZON, 0, Math.PI * 2);
    // A shape is drawn upright, and its top comes to lie towards the north.
    land.holes.push(new Path().moveTo(x0, -z1).lineTo(x0, -z0).lineTo(x1, -z0).lineTo(x1, -z1));
    const outer = new Mesh(
        new ShapeGeometry(land, 48).rotateX(-Math.PI / 2),
        litMaterial(uniforms, { surface: 'plain', colour: EARTH }),
    );
    inner.receiveShadow = outer.receiveShadow = true;
    const bodies = park.water.map(({ kind, outline, holes }) => ({
        shore: points(outline),
        islands: holes.map(points),
        tint: TINTS[kind],
    }));
    return new Group().add(inner, outer, createWater(bodies, uniforms));
}

const breathe = () => new Promise((resolve) => setTimeout(resolve));

export async function buildLand(
    park: OldPark,
    small: boolean,
    warm: (object: Object3D, scene: Scene) => void,
) {
    const uniforms = createUniforms();
    const scene = new Scene();
    // The shaders depend on the light, so it comes before anything that is warmed up.
    const lighting = createLighting(scene, uniforms);
    const add = async <T extends Object3D>(object: T): Promise<T> => {
        warm(object, scene);
        scene.add(object);
        await breathe();
        return object;
    };
    const planted = oldTrees(park);
    uniforms.groundMap.value = paintOldGround(park, small);
    uniforms.shadeMap.value = paintOldShade(
        park,
        planted.flatMap(({ x, z }) => [x, z]),
    );
    uniforms.lampMap.value = paintOldLamps(park, poolsOf(park));
    uniforms.lateMap.value = lateLight([{ level: 0, areas: [PARK_AND_LOT] }]).texture();
    await add(createGround(park, uniforms));
    const signs = createSigns();
    const street = createOldMainStreet(uniforms, signs);
    await add(street.object);
    const railroad = createRailroad(park, uniforms, signs);
    await add(railroad.object);
    const { object: fantasyland, whirls } = createFantasyland(park, uniforms, signs);
    await add(fantasyland);
    const tomorrowland = createTomorrowland(park, uniforms, signs);
    await add(tomorrowland.object);
    await add(createFrontierland(park, uniforms, signs));
    const boats = createBoats(uniforms);
    await add(boats.object);
    const trees = createTrees(planted, uniforms);
    await add(trees.object);
    const groves = createGroves(uniforms);
    await add(groves.object);
    const outside = createOutside(park, uniforms, signs);
    await add(outside.object);
    await add(signs.build(uniforms));
    const guests = createGuests(park, uniforms);
    await add(guests.object);
    for (const lamps of createOldLamps(park, uniforms)) await add(lamps);
    releaseCopies(scene);
    const moving = [street, railroad, tomorrowland, boats, whirls];
    return {
        scene,
        uniforms,
        lighting,
        setDetail({ shadowSize, plantShare, cars }: LevelSettings) {
            lighting.setShadowSize(shadowSize);
            trees.setShare(Math.max(0.5, plantShare));
            groves.setShare(plantShare);
            outside.setShare(cars / 600);
        },
        setMoment(ms: number) {
            guests.setShare(crowdAt(ms));
        },
        move: (seconds: number) => moving.forEach((each) => each.move(seconds)),
    };
}
