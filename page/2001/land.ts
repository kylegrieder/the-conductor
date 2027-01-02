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
import { GUESTS } from '../scene/crowd-plan';
import { planInBackground } from '../scene/crowd-planner';
import { createEmbankment } from '../scene/embankment';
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
import type { LevelSettings } from '../scene/quality';
import { createRandom } from '../scene/random';
import { releaseCopies } from '../scene/release-copies';
import { createRideBoats } from '../scene/ride-boats';
import { paintMainStreet } from '../scene/street-paving';
import { paintSquareIsland } from '../scene/town-square';
import { createStreets } from '../scene/streets';
import { createSurroundings } from '../scene/surroundings';
import { createTracks } from '../scene/tracks';
import { createWhirls } from '../scene/whirl';
import { WHIRLS } from '../scene/whirling-rides';
import type { OldLand } from '../then/era';
import {
    createCalifornia2001,
    createEntrance2001,
    createRivers2001,
    createTomorrowland2001,
    createToontown2001,
    createWest2001,
} from './lands';
import { inCarsLand } from './regions';
import { asOf2001 } from './map-2001';
import { crowdAt, trafficAt } from './opening-day';
import { createPeaks } from './peaks';
import { addSunFaces } from './pier';
import { oldCurve } from './railroad';
import { MALIBOOMER_RIDE, ORANGE_RIDE } from './rides';
import { tintTomorrowland } from './tint';

const LONGEST_STEP = 0.1;
const none = () => undefined;
const SCREAMIN = { track: '#1f7f86', sky: '#b8522a', trains: ['#d8662a', '#2f8f9a'] } as const;
const LATER_RIDES = new Set(['Inside Out', 'Silly Symphony Swings']);
const OLD_WHIRLS = WHIRLS.filter(({ ride, at }) => !LATER_RIDES.has(ride) && !inCarsLand(...at));
const LAYERS: Layers = {
    hasStage: false,
    courts: none,
    desert: none,
    streets(brush) {
        paintDowntown(brush);
        paintHubBrick(brush);
        paintMainStreet(brush);
    },
    lawns: paintSquareIsland,
};

const breathe = () => new Promise((resolve) => setTimeout(resolve));

function createWheel(uniforms: Uniforms) {
    const wheel = createPalARound(uniforms, addSunFaces);
    wheel.object.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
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
    const guests = planInBackground(map, 13, GUESTS);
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
        () => createRivers2001(map, uniforms),
        () => createToontown2001(map, uniforms),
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
    const railroad = oldCurve(map);
    const whirls = createWhirls([...OLD_WHIRLS, ORANGE_RIDE, MALIBOOMER_RIDE], uniforms);
    const moving = [
        createTracks(map, uniforms, { railroad, streets: false, pier: SCREAMIN }),
        // The submarines had been tied up since 1998, and Winnie the Pooh opened in 2003
        createRideBoats(uniforms, ['submarines', 'beehives']),
        whirls,
        createWheel(uniforms),
        createRockets(map, uniforms),
    ];
    for (const { object } of moving) await add(object);
    const crowd = createCrowd(createCrowdMaterial(uniforms), await guests());
    await add(crowd.object);
    releaseCopies(scene);
    let last = 0;
    return {
        scene,
        uniforms,
        lighting,
        setDetail({ shadowSize, plantShare, cars: most }: LevelSettings) {
            lighting.setShadowSize(shadowSize);
            planting.setShare(plantShare);
            surroundings.setShare(plantShare);
            cars.setLimit(most);
        },
        setMoment(ms) {
            const share = crowdAt(ms);
            whirls.rest(share === 0);
            const downtown = share * 0.5;
            const parks = { dl: share, dca: share, gates: share, island: share, redwood: share };
            crowd.setAmount({ ...parks, downtown });
            cars.setTraffic({ level: trafficAt(ms), pace: 0.8 });
        },
        move(seconds) {
            for (const each of moving) each.move(seconds);
            // The cars count on from where they are, unlike the rides
            cars.move(Math.min(LONGEST_STEP, Math.max(0, seconds - last)));
            last = seconds;
        },
    };
}
