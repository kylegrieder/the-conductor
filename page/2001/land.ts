import { Group, Scene, type Object3D } from 'three';

import type { ResortMap } from '../map/types';
import { createAdventureland } from '../scene/adventureland';
import { createAstroRockets } from '../scene/astro-orbitor';
import { createBridges } from '../scene/bridges';
import { createPlainBuildings } from '../scene/buildings';
import { createCars } from '../scene/cars';
import { createCastle } from '../scene/castle';
import { paintDowntown } from '../scene/downtown-paving';
import { createCrowd, createCrowdMaterial } from '../scene/crowd';
import { planInBackground } from '../scene/crowd-planner';
import { createEmbankment, trackHeight } from '../scene/embankment';
import { FANTASYLAND_WHIRLS } from '../scene/fantasyland-rides';
import { createFantasyland } from '../scene/fantasyland';
import { createFences } from '../scene/fences';
import { createGround } from '../scene/ground';
import type { Layers } from '../scene/ground-paint';
import { paintHubBrick } from '../scene/hub-paving';
import { createLighting } from '../scene/lighting';
import { createMainStreet } from '../scene/main-street';
import { createUniforms, type Uniforms } from '../scene/materials';
import { createNewOrleans } from '../scene/new-orleans';
import { createPalARound, WHEEL } from '../scene/pal-a-round';
import { createParkedCars } from '../scene/parked-cars';
import { createPlanting } from '../scene/planting';
import { createProps } from '../scene/props';
import { LEVELS, type LevelSettings } from '../scene/quality';
import { curveOf } from '../scene/railroad-line';
import { createRandom } from '../scene/random';
import { releaseCopies } from '../scene/release-copies';
import { createRideBoats } from '../scene/ride-boats';
import { paintMainStreet } from '../scene/street-paving';
import { createStreets } from '../scene/streets';
import { createSurroundings } from '../scene/surroundings';
import { createTracks } from '../scene/tracks';
import { createWhirls } from '../scene/whirl';
import type { OldLand } from '../then/era';
import {
    createCalifornia2001,
    createEntrance2001,
    createRivers2001,
    createTomorrowland2001,
    createToontown2001,
    createWest2001,
} from './lands';
import { asOf2001 } from './map-2001';
import { crowdAt } from './opening-day';
import { createPeaks } from './peaks';
import { addSunFaces } from './pier';
import { tintTomorrowland } from './tint';

const none = () => undefined;
const SCREAMIN = { track: '#1f7f86', sky: '#b8522a', trains: ['#d8662a', '#2f8f9a'] } as const;
const LAYERS: Layers = {
    hasStage: false,
    courts: none,
    desert: none,
    streets(brush) {
        paintDowntown(brush);
        paintHubBrick(brush);
        paintMainStreet(brush);
    },
    lawns: none,
};

const breathe = () => new Promise((resolve) => setTimeout(resolve));

// The old north side ran at the height of the ground, where today's climbs over the paths.
const oldHeight = (x: number, z: number): number =>
    z < -46 ? trackHeight(0, 0) : trackHeight(x, z);

function createWheel(uniforms: Uniforms) {
    const wheel = createPalARound(uniforms, addSunFaces);
    wheel.object.position.set(WHEEL.x, 2.85, WHEEL.z);
    wheel.object.rotation.y = -0.7;
    return wheel;
}

function createRockets(map: ResortMap, uniforms: Uniforms) {
    const rockets = createAstroRockets(uniforms);
    const { x = 0, z = 0 } = map.props.find(({ kind }) => kind === 'astro') ?? {};
    rockets.object.position.set(x, 0, z);
    return rockets;
}

export async function buildLand(
    today: ResortMap,
    small: boolean,
    warm: (object: Object3D, scene: Scene) => void,
): Promise<OldLand> {
    const map = asOf2001(today);
    const guests = planInBackground(map, 13, LEVELS[small ? 'medium' : 'high'].people);
    const uniforms = createUniforms();
    const random = createRandom(7);
    const scene = new Scene();
    // The shaders depend on the light, so it comes before anything that is warmed up.
    const lighting = createLighting(scene, uniforms);
    const add = async <T extends Object3D>(object: T): Promise<T> => {
        warm(object, scene);
        scene.add(object);
        await breathe();
        return object;
    };
    await add(createGround(map, uniforms, random, small, LAYERS));
    const stands: readonly (() => Object3D)[] = [
        () => tintTomorrowland(createPlainBuildings(map, uniforms, random), map),
        () => createMainStreet(uniforms),
        () => createCastle(uniforms),
        () => createFantasyland(map, uniforms),
        () => createTomorrowland2001(map, uniforms),
        () => createNewOrleans(uniforms),
        () => createAdventureland(uniforms),
        () => createRivers2001(uniforms),
        () => createToontown2001(uniforms),
        () => createCalifornia2001(map, uniforms),
        () => createEntrance2001(uniforms),
        () => createWest2001(uniforms),
        () => createPeaks(map, uniforms),
        () => createProps(map, uniforms),
        () =>
            new Group().add(
                createStreets(map, uniforms),
                createBridges(map, uniforms),
                createFences(map, uniforms),
                createEmbankment(uniforms),
            ),
    ];
    for (const stand of stands) await add(stand());
    const planting = createPlanting(map, uniforms, random);
    await add(planting.object);
    const surroundings = createSurroundings(map, uniforms);
    await add(surroundings.object);
    const parked = createParkedCars(map, uniforms);
    parked.setShare(0.7);
    await add(parked.object);
    const cars = createCars(map, uniforms, createRandom(23));
    await add(cars.object);
    const railroad = curveOf(map.railroad, oldHeight, true);
    const moving = [
        createTracks(map, uniforms, { railroad, streets: false, pier: SCREAMIN }),
        // The submarines had been tied up out of sight since 1998
        createRideBoats(uniforms, 'submarines'),
        createWhirls(FANTASYLAND_WHIRLS, uniforms),
        createWheel(uniforms),
        createRockets(map, uniforms),
    ];
    for (const { object } of moving) await add(object);
    const crowd = createCrowd(createCrowdMaterial(uniforms), await guests());
    await add(crowd.object);
    releaseCopies(scene);
    return {
        scene,
        uniforms,
        lighting,
        setDetail({ shadowSize, plantShare, people, cars: most }: LevelSettings) {
            lighting.setShadowSize(shadowSize);
            planting.setShare(plantShare);
            surroundings.setShare(plantShare);
            cars.setLimit(most);
            crowd.setLimit(people);
        },
        setMoment(ms) {
            const share = crowdAt(ms);
            const downtown = share * 0.5;
            crowd.setAmount({ dl: share, dca: share, gates: share, island: share, downtown });
        },
        move: (seconds) => moving.forEach((each) => each.move(seconds)),
    };
}
