import { BoxGeometry, Color, Group, Mesh, type Object3D } from 'three';

import type { ResortMap } from '../map/types';
import { buildingMesh } from './building-mesh';
import { instanced, type Instance } from './instances';
import { litMaterial, type Uniforms } from './materials';
import { createPieces } from './pieces';
import { lumpy, palmGeometry } from './plant-shapes';
import { between, createRandom, pick } from './random';
import { wedge } from './shapes';
import { createTramBridge } from './tram-bridge';
import { createStreetFurniture } from './street-furniture';
import { createCrossings, createSurroundingGround } from './surrounding-ground';
import { surroundingTrees } from './surrounding-spots';
import { toGeometry } from './triangle-list';

const LEAVES = ['#4a6b36', '#58763c', '#3d5f35', '#667f45', '#466540'] as const;
const HOUSES = ['#d8d0c0', '#c9bda8', '#e0dccf', '#bfb7a6', '#cfc4b8'] as const;

export interface Surrounding {
    readonly object: Object3D;
    // How many of the trees are drawn, from 0 to 1.
    setShare(share: number): void;
}

// Everything the map has west of Walnut Street is somebody's home.
const WALNUT_STREET = -88;

function createBlocks(map: ResortMap, uniforms: Uniforms): Mesh {
    const buildings = map.surroundings.buildings.map((building) => {
        const [x = 0] = building.outline;
        return building.style || x > WALNUT_STREET
            ? building
            : { ...building, style: 'flats' as const };
    });
    const only = { ...map, buildings, rocks: [], mesas: [] };
    const mesh = new Mesh(
        toGeometry(buildingMesh(only, createRandom(41))),
        litMaterial(uniforms, { surface: 'wall', vertexColors: true }),
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

// One plain house with a pitched roof, one unit wide and deep.
function houseShape(uniforms: Uniforms): Mesh {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    put(new BoxGeometry(0.94, 0.4, 0.94), '#ffffff', [0, 0.2, 0]);
    put(wedge(1, 0.24, 1), '#8f8078', [0, 0.4, 0]);
    return pieces.build(uniforms);
}

function createHouses({ surroundings: { houses } }: ResortMap, uniforms: Uniforms): Object3D {
    const random = createRandom(43);
    const { geometry, material } = houseShape(uniforms);
    const list = Array.from({ length: houses.length / 4 }, (_, i): Instance => {
        const [x0 = 0, z0 = 0, x1 = 0, z1 = 0] = houses.slice(i * 4, i * 4 + 4);
        return {
            at: [(x0 + x1) / 2, 0, (z0 + z1) / 2],
            size: [x1 - x0, between(random, 0.9, 1.3), z1 - z0],
            colour: new Color(pick(random, HOUSES)),
        };
    });
    return instanced(
        geometry,
        [material].flat()[0] ?? litMaterial(uniforms, { surface: 'plain' }),
        list,
    );
}

function createTrees(map: ResortMap, uniforms: Uniforms) {
    const random = createRandom(47);
    const trees = surroundingTrees(map)
        .map((tree) => ({ tree, order: random() }))
        .sort((a, b) => a.order - b.order)
        .map(({ tree }) => tree);
    const round = trees
        .filter(({ kind }) => kind === 'round')
        .map(({ x, z, young }): Instance => {
            const size = between(random, 0.6, 1.05) * (young ? 0.5 : 1);
            const colour = new Color(pick(random, LEAVES)).multiplyScalar(
                between(random, 0.8, 1.2),
            );
            return { at: [x, size * 0.72, z], size: [size, size * 1.1, size], colour };
        });
    const palms = trees
        .filter(({ kind }) => kind === 'palm')
        .map(({ x, z }): Instance => {
            const turn = between(random, 0, 6);
            return { at: [x, 0, z], size: [1, between(random, 1.3, 1.8), 1], turn };
        });
    return [
        instanced(lumpy(0), litMaterial(uniforms, { surface: 'leaf' }), round),
        instanced(
            palmGeometry(),
            litMaterial(uniforms, { surface: 'plain', vertexColors: true }),
            palms,
        ),
    ];
}

export function createSurroundings(map: ResortMap, uniforms: Uniforms): Surrounding {
    const trees = createTrees(map, uniforms);
    const counts = trees.map(({ count }) => count);
    return {
        object: new Group().add(
            createSurroundingGround(map, uniforms),
            createCrossings(map, uniforms),
            createStreetFurniture(map, uniforms),
            createTramBridge(map, uniforms),
            createBlocks(map, uniforms),
            createHouses(map, uniforms),
            ...trees,
        ),
        setShare(share) {
            trees.forEach((mesh, i) => (mesh.count = Math.round((counts[i] ?? 0) * share)));
        },
    };
}
