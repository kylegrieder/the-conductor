import {
    BoxGeometry,
    BufferGeometry,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    SphereGeometry,
} from 'three';

import { WALL } from './architecture';
import type { Pieces, Put } from './pieces';

export type RoofKind = 'mansard' | 'hip' | 'gable';
export type Crown = 'pediment' | 'arch' | 'stepped';

export interface Turret {
    // Which end of the front it stands at, walking the same way as its row.
    readonly at: 'start' | 'middle' | 'end';
    readonly top: 'cone' | 'dome';
    readonly colour: string;
}

export interface Front {
    readonly name: string;
    // Its share of the row, against its neighbours.
    readonly width: number;
    readonly storeys: number;
    readonly wall: string;
    readonly trim: string;
    readonly pattern?: number;
    readonly roof?: { readonly kind: RoofKind; readonly colour: string };
    // What stands up above the middle of the cornice.
    readonly crown?: Crown;
    readonly awning?: readonly [string, string];
    // Windows that stick out over the pavement on the upper floors.
    readonly bays?: number;
    readonly turret?: Turret;
    readonly balcony?: boolean;
}

type Spot = readonly [x: number, z: number];
export interface Row {
    readonly from: Spot;
    readonly to: Spot;
    // Which side of the walker the row stands on.
    readonly side?: 'left' | 'right';
    readonly depth: number;
    readonly fronts: readonly Front[];
}

const STOREY = 0.44;
const TAR = '#7d7a74';

// A roof with its ridge running back from the street.
export function wedge(width: number, height: number, depth: number): BufferGeometry {
    const [x, z] = [width / 2, depth / 2];
    const [a, b, top] = [
        [-x, 0],
        [x, 0],
        [0, height],
    ] as const;
    const at = ([px, y]: readonly [number, number], pz: number) => [px, y, pz];
    const slope = (from: readonly [number, number], to: readonly [number, number]) => [
        ...[at(from, z), at(from, -z), at(to, -z)],
        ...[at(from, z), at(to, -z), at(to, z)],
    ];
    const points = [
        ...[at(a, z), at(b, z), at(top, z)],
        ...[at(b, -z), at(a, -z), at(top, -z)],
        ...slope(b, top),
        ...slope(top, a),
    ];
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3));
    geometry.computeVertexNormals();
    return geometry;
}

// Four slopes rising to a smaller flat top.
export function slopes(
    width: number,
    height: number,
    depth: number,
    share: number,
): BufferGeometry {
    const geometry = new CylinderGeometry(share * Math.SQRT1_2, Math.SQRT1_2, 1, 4)
        .rotateY(Math.PI / 4)
        .scale(width, height, depth)
        .toNonIndexed();
    geometry.computeVertexNormals();
    return geometry;
}

interface Place {
    readonly put: Put;
    readonly x: number;
    readonly width: number;
    readonly depth: number;
    readonly eaves: number;
}

function addRoof({ put, x, width, depth, eaves }: Place, { roof, wall }: Front): void {
    const middle = -depth / 2;
    if (!roof) {
        put(new BoxGeometry(width * 0.96, 0.02, depth * 0.96), TAR, [x, eaves + 0.01, middle]);
        return;
    }
    const height = Math.min(0.42, Math.min(width, depth) * 0.45);
    if (roof.kind === 'gable') {
        put(wedge(width * 1.04, height, depth), roof.colour, [x, eaves, middle]);
        put(wedge(width * 0.9, height * 0.84, 0.03), wall, [x, eaves, 0.01]);
        return;
    }
    const share = roof.kind === 'mansard' ? 0.72 : 0.12;
    const shape = slopes(width, height, depth, share);
    put(shape, roof.colour, [x, eaves + height / 2, middle]);
}

function addCrown({ put, x, width, eaves }: Place, { crown, wall, trim, roof }: Front): void {
    if (!roof) put(new BoxGeometry(width, 0.1, 0.06), wall, [x, eaves + 0.05, -0.03]);
    const top = roof ? eaves : eaves + 0.09;
    const wide = Math.min(width * 0.55, 0.9);
    if (crown === 'pediment') {
        put(wedge(wide * 1.12, 0.24, 0.07), trim, [x, top, -0.01]);
        put(wedge(wide * 0.86, 0.17, 0.02), wall, [x, top + 0.02, 0.03]);
    }
    if (crown === 'arch') {
        const arch = new CylinderGeometry(wide / 2, wide / 2, 0.07, 14, 1, false, 0, Math.PI);
        put(arch.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), trim, [x, top, 0], (piece) => {
            piece.scale.y = 0.5;
        });
    }
    if (crown === 'stepped') {
        put(new BoxGeometry(wide * 1.3, 0.1, 0.07), wall, [x, top + 0.05, -0.01]);
        put(new BoxGeometry(wide * 0.7, 0.12, 0.07), wall, [x, top + 0.15, -0.01]);
        put(new BoxGeometry(wide * 0.76, 0.03, 0.09), trim, [x, top + 0.22, -0.01]);
    }
}

function addAwning({ put, x, width }: Place, colours: readonly [string, string]): void {
    const stripes = Math.max(3, Math.round((width * 0.86) / 0.12) | 1);
    const wide = (width * 0.86) / stripes;
    for (let i = 0; i < stripes; i++) {
        const at = [x + (i - (stripes - 1) / 2) * wide, STOREY * 0.86, 0.1] as const;
        put(new BoxGeometry(wide, 0.015, 0.22), colours[i % 2] ?? colours[0], at, (cloth) => {
            cloth.rotation.x = 0.45;
        });
    }
}

function addBays({ put, x, width, eaves }: Place, { bays = 0, trim, wall }: Front): void {
    for (let i = 0; i < bays; i++) {
        const at = x + ((i + 0.5) / bays - 0.5) * width * 0.9;
        const wide = Math.min(0.34, (width / bays) * 0.6);
        const height = eaves - STOREY - 0.06;
        put(
            new BoxGeometry(wide, height, 0.12),
            wall,
            [at, STOREY + height / 2, 0.06],
            undefined,
            WALL.victorian,
        );
        put(new BoxGeometry(wide * 1.12, 0.04, 0.16), trim, [at, STOREY + height, 0.07]);
        put(new BoxGeometry(wide * 1.12, 0.04, 0.15), trim, [at, STOREY, 0.07]);
    }
}

function addTurret(place: Place, { at, top, colour }: Turret, front: Front, along: number): void {
    const { put, x, width, eaves } = place;
    const radius = Math.min(0.26, width * 0.24);
    const side = { start: -along, middle: 0, end: along }[at];
    const [centre, height] = [x + side * (width / 2 - radius * 0.8), eaves + 0.24];
    const z = -radius * 0.55;
    const walls = new CylinderGeometry(radius, radius, height, 8);
    put(walls, front.wall, [centre, height / 2, z], undefined, WALL.victorian);
    put(new CylinderGeometry(radius * 1.16, radius * 1.05, 0.06, 8), front.trim, [
        centre,
        height,
        z,
    ]);
    if (top === 'cone') {
        put(new ConeGeometry(radius * 1.14, radius * 2.3, 8), colour, [
            centre,
            height + 0.03 + radius * 1.15,
            z,
        ]);
    } else {
        const dome = new SphereGeometry(radius * 1.05, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
        put(dome, colour, [centre, height + 0.03, z]);
        put(new ConeGeometry(0.03, 0.2, 5), front.trim, [centre, height + radius + 0.12, z]);
    }
}

function addFront(place: Place, front: Front, along: number): void {
    const { put, x, width, depth, eaves } = place;
    const { wall, trim, pattern = WALL.victorian, awning, turret, balcony } = front;
    put(new BoxGeometry(width, eaves, depth), wall, [x, eaves / 2, -depth / 2], undefined, pattern);
    // Shop windows, in a frame that hides the upstairs pattern on the ground floor.
    const shop = [x, STOREY * 0.46, 0.012] as const;
    put(new BoxGeometry(width * 0.92, STOREY * 0.92, 0.03), trim, shop, undefined, WALL.ribbon);
    put(new BoxGeometry(width, 0.045, 0.07), trim, [x, STOREY * 0.97, 0.03]);
    put(new BoxGeometry(width * 1.01, 0.07, 0.11), trim, [x, eaves - 0.02, 0.03]);
    addRoof(place, front);
    addCrown(place, front);
    addBays(place, front);
    if (awning) addAwning(place, awning);
    if (balcony) {
        put(new BoxGeometry(width * 0.9, 0.03, 0.2), trim, [x, STOREY + 0.02, 0.1]);
        put(new BoxGeometry(width * 0.9, 0.12, 0.015), trim, [x, STOREY + 0.09, 0.2]);
    }
    if (turret) addTurret(place, turret, front, along);
}

export function addRow(pieces: Pieces, { from, to, side = 'left', depth, fronts }: Row): void {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dz);
    const along = side === 'left' ? 1 : -1;
    // Models face along +z, so this turns them towards the walker.
    const turn = Math.atan2(-dz * along, dx * along);
    const put = pieces.group(from[0], from[1], 1, { turn });
    const total = fronts.reduce((sum, { width }) => sum + width, 0);
    let walked = 0;
    for (const front of fronts) {
        const width = (front.width / total) * length;
        const x = along * (walked + width / 2);
        const eaves = front.storeys * STOREY + 0.04;
        addFront({ put, x, width, depth, eaves }, front, along);
        walked += width;
    }
}
