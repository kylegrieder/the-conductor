import {
    BoxGeometry,
    BufferGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    Float32BufferAttribute,
    SphereGeometry,
    type Object3D,
} from 'three';

import { WALL } from './architecture';
import type { Pieces, Put } from './pieces';

export type RoofKind = 'mansard' | 'hip' | 'gable';
export type Crown = 'pediment' | 'arch' | 'stepped';

export interface Turret {
    // Which end of the front it stands at, walking the same way as its row.
    readonly at: 'start' | 'middle' | 'end';
    readonly top: 'cone' | 'dome' | 'mansard';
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
    // The colour of an iron rail along the top of the roof.
    readonly cresting?: string;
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

export const SHOP_DEPTH = 0.36;
const STOREY = 0.44;
// Bright sun turns brick orange, so walls are painted a little greyer than they photograph.
function weathered(wall: string): string {
    const colour = new Color(wall);
    const { h, s, l } = colour.getHSL({ h: 0, s: 0, l: 0 });
    return `#${colour.setHSL(h, s * 0.84, l).getHexString()}`;
}

const TAR = '#cfccc4';
const MANSARD = 0.28;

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
    if (roof.kind === 'mansard') {
        const lean = (piece: Object3D) => {
            piece.rotation.x = -0.32;
        };
        put(new BoxGeometry(width, MANSARD, 0.05), roof.colour, [x, eaves + 0.13, -0.07], lean);
        const top = [x, eaves + 0.12, middle - 0.06] as const;
        put(new BoxGeometry(width * 0.98, 0.24, depth - 0.14), roof.colour, top);
        return;
    }
    const shape = slopes(width, height, depth, 0.12);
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

// A square tower under a steep roof that is cut off flat.
function addTower({ put, eaves }: Place, x: number, colour: string, front: Front): void {
    const wide = 0.44;
    const z = -wide / 2 + 0.05;
    const height = eaves + 0.16;
    const wall = new BoxGeometry(wide, height, wide);
    put(wall, front.wall, [x, height / 2, z], undefined, WALL.victorian);
    put(new BoxGeometry(wide * 1.16, 0.06, wide * 1.16), front.trim, [x, height, z]);
    put(slopes(wide * 1.04, 0.42, wide * 1.04, 0.55), colour, [x, height + 0.24, z]);
    put(new BoxGeometry(wide * 0.64, 0.04, wide * 0.64), front.trim, [x, height + 0.46, z]);
    put(new BoxGeometry(0.1, 0.2, 0.06), front.trim, [x, height + 0.17, z + wide * 0.46]);
    put(new CylinderGeometry(0.008, 0.008, 0.36, 4), '#e8e4d8', [x, height + 0.66, z]);
}

function addDormers({ put, x, width, eaves }: Place, { roof, trim, cresting }: Front): void {
    if (roof?.kind === 'mansard') {
        const count = Math.max(1, Math.round(width / 0.3));
        for (let i = 0; i < count; i++) {
            const at = x + ((i + 0.5) / count - 0.5) * width * 0.86;
            put(new BoxGeometry(0.1, 0.15, 0.08), trim, [at, eaves + 0.1, -0.03]);
        }
    }
    if (cresting) {
        const height = roof ? MANSARD : 0.1;
        put(new BoxGeometry(width * 0.9, 0.07, 0.012), cresting, [x, eaves + height + 0.03, -0.1]);
    }
}

function addTurret(place: Place, { at, top, colour }: Turret, front: Front, along: number): void {
    const { put, x, width, eaves } = place;
    const radius = Math.min(0.26, width * 0.24);
    const side = { start: -along, middle: 0, end: along }[at];
    const [centre, height] = [x + side * (width / 2 - radius * 0.8), eaves + 0.24];
    const z = -radius * 0.55;
    if (top === 'mansard') return addTower(place, centre, colour, front);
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
    const { trim, pattern = WALL.victorian, awning, turret, balcony } = front;
    const { wall } = front;
    put(new BoxGeometry(width, eaves, depth), wall, [x, eaves / 2, -depth / 2], undefined, pattern);
    // Shop windows, in a frame that hides the upstairs pattern on the ground floor.
    const shop = [x, STOREY * 0.46, 0.012] as const;
    put(new BoxGeometry(width * 0.92, STOREY * 0.92, 0.03), trim, shop, undefined, WALL.ribbon);
    put(new BoxGeometry(width, 0.045, 0.07), trim, [x, STOREY * 0.97, 0.03]);
    put(new BoxGeometry(width * 1.01, 0.07, 0.11), trim, [x, eaves - 0.02, 0.03]);
    addRoof(place, front);
    addCrown(place, front);
    addBays(place, front);
    addDormers(place, front);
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
        const painted = { ...front, wall: weathered(front.wall) };
        addFront({ put, x, width, depth, eaves }, painted, along);
        walked += width;
    }
}
