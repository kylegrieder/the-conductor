import {
    BoxGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    Group,
    type BufferGeometry,
    type Object3D,
} from 'three';

import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';
import { createAstroRockets } from './astro-orbitor';
import { addGrizzlyPeak, FACING } from './grizzly-peak';
import type { Uniforms } from './materials';
import { matterhornGeometry } from './matterhorn';
import { createPalARound } from './pal-a-round';
import { createPieces, type Put } from './pieces';
import { createProps } from './props';
import { addSpaceMountain } from './space-mountain';

type Paint = (height: number, facingUp: number, x: number) => Color;
interface Crag {
    readonly width: number;
    readonly depth: number;
    readonly height: number;
    readonly roughness: number;
    readonly lean: number;
}

const palette = (...colours: string[]) => colours.map((colour) => new Color(colour));

function crag({ width, depth, height, roughness, lean }: Crag, paint: Paint): BufferGeometry {
    const geometry = new CylinderGeometry(0.03, 1, 1, 46, 26, true)
        .translate(0, 0.5, 0)
        .toNonIndexed();
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
        const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
        const angle = Math.atan2(z, x);
        const ridges =
            Math.abs(Math.sin(angle * 2.5 + y * 2.2)) * 1.1 -
            0.5 +
            0.5 * Math.sin(angle * 7 - y * 9) +
            0.28 * Math.sin(angle * 15 + y * 21);
        const reach = Math.hypot(x, z) ** 0.86 * (1 + roughness * ridges);
        const bumps = 1 + roughness * 0.12 * Math.sin(angle * 5 + y * 6) * (1 - y);
        position.setXYZ(
            i,
            Math.cos(angle) * reach * width + lean * y * y * width,
            y * height * bumps,
            Math.sin(angle) * reach * depth,
        );
    }
    geometry.computeVertexNormals();
    const normal = geometry.getAttribute('normal');
    const colours = Array.from({ length: position.count }, (_, i) =>
        paint(position.getY(i) / height, normal.getY(i), position.getX(i)).toArray(),
    ).flat();
    return geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
}

function addButte(put: Put, radius: number, height: number): void {
    const [red, pale, dark] = palette('#c9753f', '#e09a62', '#a95a30') as [Color, Color, Color];
    const shape = { width: radius, depth: radius * 0.8, height, roughness: 0.2, lean: 0.12 };
    const paint: Paint = (y) => {
        const band = Math.sin(y * 26);
        if (band > 0.3) return pale;
        return band < -0.5 ? dark : red;
    };
    put(crag(shape, paint), 'painted', [0, 0, 0]);
}

function addGuardiansTower(put: Put): void {
    put(new BoxGeometry(4.2, 1.7, 4.4), '#8a7a6a', [0, 0.85, 0]);
    put(new BoxGeometry(3.1, 5.4, 2.7), '#a8703c', [0, 2.9, 0.2]);
    put(new BoxGeometry(2.2, 1.2, 2), '#c9873e', [0, 6.1, 0.2]);
    put(new CylinderGeometry(0.5, 1, 1, 10), '#e0a24a', [0, 7.1, 0.2]);
    for (let i = 0; i < 6; i++) {
        const pipe = i % 2 ? '#4e9a9a' : '#d9b25a';
        put(new CylinderGeometry(0.13, 0.13, 5.8, 8), pipe, [-1.45 + i * 0.58, 3, 1.62]);
        put(new ConeGeometry(0.17, 1, 8), '#d9b25a', [-1.4 + i * 0.56, 6.1, 1.4]);
    }
    for (let i = 0; i < 4; i++) {
        put(new BoxGeometry(3.4, 0.16, 3), '#5f4a3a', [0, 1.8 + i * 1.15, 0.2]);
    }
}

export function placeOf(map: ResortMap, name: string): { readonly x: number; readonly z: number } {
    const ride = RIDES.find((known) => known.name === name);
    const place = map.rides.find(({ id }) => id === ride?.id);
    if (!place) throw new Error(`${name} is not on the map`);
    return place;
}

export interface Landmarks {
    readonly object: Object3D;
    readonly solid: Object3D;
    move(seconds: number): void;
}

export function createLandmarks(map: ResortMap, uniforms: Uniforms): Landmarks {
    const pieces = createPieces();
    const { matterhorn, space, butte, grizzly, guardians } = map.landmarks;
    pieces.group(matterhorn[0], matterhorn[1])(matterhornGeometry(), 'painted', [0, 0, 0]);
    addGrizzlyPeak(pieces.group(grizzly[0], grizzly[1], 1, { turn: FACING }));
    addButte(pieces.group(butte[0], butte[1]), 1.3, 3);
    addSpaceMountain(pieces.group(space[0], space[1]), space[2]);
    addGuardiansTower(pieces.group(guardians[0], guardians[1]));

    const solid = new Group().add(pieces.build(uniforms), createProps(map, uniforms));
    const { object: pier, move } = createPalARound(uniforms);
    const { x, z } = placeOf(map, 'Pixar Pal-A-Round');
    pier.position.set(x, 2.85, z);
    // The mapped wheel runs from north-west to south-east.
    pier.rotation.y = -0.7;
    const rockets = createAstroRockets(uniforms);
    const orbitor = placeOf(map, 'Astro Orbitor');
    rockets.object.position.set(orbitor.x, 0, orbitor.z);
    return {
        object: new Group().add(solid, pier, rockets.object),
        solid,
        move(seconds) {
            move(seconds);
            rockets.move(seconds);
        },
    };
}
