import {
    BoxGeometry,
    CircleGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    Group,
    SphereGeometry,
    TorusGeometry,
    type BufferGeometry,
    type Object3D,
} from 'three';

import { RIDES } from '../../shared/rides';
import type { ResortMap } from '../map/types';
import type { Uniforms } from './materials';
import { createPieces, type Put } from './pieces';

const FULL_TURN = Math.PI * 2;
const BIG_THUNDER = [
    [-11.6, -45.6, 1, 3.9],
    [-10.3, -44.3, 0.8, 3.1],
    [-12.7, -44, 0.8, 2.8],
    [-11, -47.1, 0.9, 3.3],
    [-9.6, -46.3, 0.6, 2.2],
] as const;

type Paint = (height: number, facingUp: number, x: number) => Color;
interface Crag {
    readonly width: number;
    readonly depth: number;
    readonly height: number;
    readonly roughness: number;
    readonly lean: number;
}

const palette = (...colours: string[]) => colours.map((colour) => new Color(colour));
const around = (count: number, draw: (angle: number, i: number) => void) => {
    for (let i = 0; i < count; i++) draw((i / count) * FULL_TURN, i);
};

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

function addMatterhorn(put: Put): void {
    const [light, dark, snow] = palette('#8d8f92', '#76716c', '#f7fbff') as [Color, Color, Color];
    const shape = { width: 3.2, depth: 4, height: 6.6, roughness: 0.2, lean: 0.1 };
    const paint: Paint = (y, up, x) => {
        if (y > 0.42 + 0.1 * Math.sin(x * 5) || (up > 0.42 && y > 0.18)) return snow;
        return Math.sin(y * 30 + x * 3) > 0 ? light : dark;
    };
    put(crag(shape, paint), 'painted', [0, 0, 0]);
}

function addGrizzlyPeak(put: Put): void {
    const [light, dark, moss] = palette('#8d7458', '#6f5a45', '#58713a') as [Color, Color, Color];
    const shape = { width: 2.3, depth: 2.3, height: 4.3, roughness: 0.24, lean: -0.22 };
    const paint: Paint = (y, up, x) => {
        if (up > 0.35 && y < 0.75) return moss;
        return Math.sin(y * 22 + x * 4) > 0 ? light : dark;
    };
    put(crag(shape, paint), 'painted', [0, 0, 0]);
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

function addSpaceMountain(put: Put, radius: number): void {
    put(new CylinderGeometry(radius * 1.06, radius * 1.1, 0.8, 64), '#dfe6ea', [0, 0.4, 0]);
    put(new CylinderGeometry(0.5, radius, 3.5, 64, 1), '#f4f7f9', [0, 2.5, 0]);
    around(32, (angle) => {
        const [x, z] = [Math.cos(angle) * radius * 0.58, Math.sin(angle) * radius * 0.58];
        put(new BoxGeometry(0.07, 0.12, 4.35), '#c5d0d8', [x, 2.56, z], (rib) =>
            rib.lookAt(0, 4.42, 0),
        );
    });
    around(10, (angle) => {
        const at = [Math.cos(angle) * 1.05, 4.4, Math.sin(angle) * 1.05] as const;
        put(new ConeGeometry(0.07, 2.1, 8), '#ffffff', at);
    });
    put(new ConeGeometry(0.1, 2.6, 8), '#ffffff', [0, 5.2, 0]);
}

const PINK = '#e7c3bd';
const ROSE = '#d8b3b4';
const TRIM = '#f3e3d6';
const CASTLE_ROOF = '#3f6fae';
const TOWERS = [
    [-1.5, 0.55, 0.34, 1.5, 0.9, PINK],
    [1.5, 0.55, 0.34, 1.5, 0.9, PINK],
    [-0.62, 0.68, 0.27, 1.65, 0.75, PINK],
    [0.62, 0.68, 0.27, 1.65, 0.75, PINK],
    [-0.75, -0.5, 0.25, 2.5, 1.05, ROSE],
    [0.1, -0.65, 0.33, 3.05, 1.35, PINK],
    [0.85, -0.45, 0.2, 2.75, 1, ROSE],
    [1.35, -0.4, 0.22, 1.9, 0.8, PINK],
] as const;

function addTower(put: Put, [x, z, radius, height, spire, colour]: (typeof TOWERS)[number]): void {
    const eaves = height * 1.035;
    put(new CylinderGeometry(radius, radius * 1.08, height, 18), colour, [x, height / 2, z]);
    const lip = new CylinderGeometry(radius * 1.25, radius * 1.05, height * 0.07, 18);
    put(lip, TRIM, [x, height, z]);
    put(new ConeGeometry(radius * 1.3, spire, 18), CASTLE_ROOF, [x, eaves + spire / 2, z]);
    put(new ConeGeometry(0.03, 0.35, 6), '#d9a93f', [x, eaves + spire + 0.12, z]);
    around(8, (angle) => {
        const [dx, dz] = [Math.cos(angle) * radius * 1.2, Math.sin(angle) * radius * 1.2];
        put(new BoxGeometry(0.09, 0.1, 0.09), TRIM, [x + dx, height * 1.06, z + dz]);
    });
}

function addCastle(put: Put): void {
    for (const { z, width, height, depth, colour } of [
        { z: 0.1, width: 3.1, height: 1.05, depth: 1.1, colour: PINK },
        { z: -0.25, width: 1.7, height: 1.7, depth: 0.9, colour: ROSE },
    ]) {
        put(new BoxGeometry(width, height, depth), colour, [0, height / 2, z]);
        for (let x = 0.11 - width / 2; x < width / 2; x += 0.22) {
            put(new BoxGeometry(0.11, 0.12, depth * 1.03), TRIM, [x, height + 0.06, z]);
        }
    }
    const roof = new ConeGeometry(0.95, 1.05, 4).rotateY(Math.PI / 4);
    put(roof, CASTLE_ROOF, [0, 2.25, -0.25]);
    TOWERS.forEach((tower) => addTower(put, tower));
    put(new CircleGeometry(0.24, 20), '#2a1a14', [0, 0.38, 0.66], (gate) => {
        gate.scale.y = 1.5;
    });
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

function createWheel(uniforms: Uniforms): Object3D {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    put(new TorusGeometry(2.5, 0.07, 8, 64), '#e2483a', [0, 0, 0]);
    put(new TorusGeometry(1.5, 0.045, 6, 48), '#e2483a', [0, 0, 0]);
    around(12, (angle, i) => {
        const [x, y] = [Math.cos(angle), Math.sin(angle)];
        put(new BoxGeometry(0.045, 2.5, 0.045), '#f0f0ea', [x * 1.25, y * 1.25, 0], (spoke) => {
            spoke.rotation.z = angle - Math.PI / 2;
        });
        const cabin = ['#f0b83a', '#3f8fc4', '#e2483a'][i % 3] ?? '#f0b83a';
        put(new SphereGeometry(0.23, 12, 8), cabin, [x * 2.5, y * 2.5, 0]);
    });
    return pieces.build(uniforms);
}

function createWheelStand(uniforms: Uniforms): Object3D {
    const pieces = createPieces();
    const put = pieces.group(0, 0);
    for (const side of [-1, 1]) {
        put(new BoxGeometry(0.12, 3.3, 0.12), '#f0f0ea', [side * 0.75, -1.4, 0.3], (leg) => {
            leg.rotation.z = side * 0.48;
        });
    }
    return pieces.build(uniforms);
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
    const { matterhorn, space, butte, grizzly, guardians, castle } = map.landmarks;
    addMatterhorn(pieces.group(matterhorn[0], matterhorn[1]));
    addGrizzlyPeak(pieces.group(grizzly[0], grizzly[1]));
    for (const [x, z, radius, height] of [...BIG_THUNDER, [butte[0], butte[1], 1.3, 3] as const]) {
        addButte(pieces.group(x, z), radius, height);
    }
    addSpaceMountain(pieces.group(space[0], space[1]), space[2]);
    addCastle(pieces.group(castle[0], castle[1], 1.3));
    addGuardiansTower(pieces.group(guardians[0], guardians[1]));

    const solid = pieces.build(uniforms);
    const wheel = createWheel(uniforms);
    const pier = new Group().add(wheel, createWheelStand(uniforms));
    const { x, z } = placeOf(map, 'Pixar Pal-A-Round');
    pier.position.set(x, 2.85, z);
    // The mapped wheel runs from north-west to south-east.
    pier.rotation.y = -0.7;
    return {
        object: new Group().add(solid, pier),
        solid,
        move: (seconds) => {
            wheel.rotation.z = seconds * 0.12;
        },
    };
}
