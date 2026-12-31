import { BoxGeometry, Group, Mesh, type Object3D } from 'three';

import type { ResortMap } from '../map/types';
import { createAdventureland } from './adventureland';
import { createBuenaVista } from './buena-vista';
import { buildingMesh, roofUnits } from './building-mesh';
import { createCarsLand } from './cars-land';
import { createCastle } from './castle';
import { createFantasyland } from './fantasyland';
import { createHollywood } from './hollywood-land';
import { instanced } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { createMainStreet } from './main-street';
import { createNewOrleans } from './new-orleans';
import { createNorthLands } from './north-lands';
import type { Random } from './random';
import { createResortWest } from './resort-west';
import { createRiverLands } from './river-lands';
import { createSpaceLights } from './space-entrance';
import { createTomorrowland } from './tomorrowland';
import { toGeometry } from './triangle-list';
import { createWaterfront } from './waterfront-lands';

export function createPlainBuildings(map: ResortMap, uniforms: Uniforms, random: Random): Object3D {
    const walls = new Mesh(
        toGeometry(buildingMesh(map, random)),
        litMaterial(uniforms, { surface: 'wall', vertexColors: true }),
    );
    walls.castShadow = true;
    walls.receiveShadow = true;
    const units = instanced(
        new BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
        litMaterial(uniforms, { surface: 'plain', colour: '#c9ccca' }),
        roofUnits(map, random),
    );
    return new Group().add(walls, units);
}

// Each land in turn, so that whoever is building can stop for breath in between.
export const buildingParts = (
    map: ResortMap,
    uniforms: Uniforms,
    random: Random,
): readonly (() => Object3D)[] => [
    () => createPlainBuildings(map, uniforms, random),
    () => createMainStreet(uniforms),
    () => createCastle(uniforms),
    () => createFantasyland(map, uniforms),
    () => createTomorrowland(map, uniforms),
    () => createSpaceLights(uniforms),
    () => createNewOrleans(uniforms),
    () => createAdventureland(uniforms),
    () => createRiverLands(map, uniforms),
    () => createNorthLands(map, uniforms),
    () => createWaterfront(map, uniforms),
    () => createCarsLand(uniforms),
    () => createBuenaVista(uniforms),
    () => createHollywood(uniforms),
    () => createResortWest(uniforms),
];

export const createBuildings = (map: ResortMap, uniforms: Uniforms, random: Random): Object3D =>
    new Group().add(...buildingParts(map, uniforms, random).map((build) => build()));
