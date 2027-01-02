import {
    BoxGeometry,
    BufferAttribute,
    BufferGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    Group,
    IcosahedronGeometry,
    OctahedronGeometry,
    TorusGeometry,
    Vector3,
    type Object3D,
} from 'three';

import type { ResortMap } from '../../map/types';
import { WALL } from '../architecture';
import { createGlow } from '../glow';
import type { Uniforms } from '../materials';
import { around, createPieces, type Pieces, type Put } from '../pieces';
import { createRandom } from '../random';
import { addTimber, type Point } from '../timber';
import type { Corners, Tile } from './surfaces';

export interface Site {
    readonly map: ResortMap;
    readonly uniforms: Uniforms;
    // The buildings as they stand all year, which decorations are fitted to.
    readonly sources: readonly Object3D[];
}

export const [FIR, RED, GOLD, SILVER] = ['#2f4a2a', '#b5161f', '#c99a2e', '#c9ced3'];
export const WARM = '#ffc877';
export const MIXED = ['#ff3b30', '#ffb02e', '#35d05a', '#2f7dff'] as const;

export interface Tree {
    readonly tall: number;
    readonly wide: number;
    readonly colour?: string;
    readonly balls?: readonly string[];
    readonly bulbs?: readonly string[];
    readonly star?: string;
    // A garland of this colour, wound round it from top to bottom.
    readonly spiral?: string;
}

// Every side is moved out a little, so that neighbours overlap where they are lifted apart.
const LAP = 0.016;
function swollen([a, b, c]: Corners): Corners {
    const [afar, bfar, cfar] = [b.distanceTo(c), c.distanceTo(a), a.distanceTo(b)];
    const round = afar + bfar + cfar;
    const middle = a.clone().multiplyScalar(afar).addScaledVector(b, bfar).addScaledVector(c, cfar);
    middle.divideScalar(round);
    const area = b.clone().sub(a).cross(c.clone().sub(a)).length() / 2;
    const grow = (LAP * round) / (2 * area);
    // A sharp corner would otherwise stretch into a spike
    const out = (corner: Vector3) =>
        corner
            .clone()
            .sub(middle)
            .multiplyScalar(grow)
            .clampLength(0, LAP * 2)
            .add(corner);
    return [out(a), out(b), out(c)];
}
// Snow lies thick on whatever faces up as squarely as this.
const LEVEL = 0.93;
const floats = (values: readonly number[]) => new BufferAttribute(new Float32Array(values), 3);
function skin(positions: readonly number[]): BufferGeometry {
    const geometry = new BufferGeometry().setAttribute('position', floats(positions));
    geometry.computeVertexNormals();
    return geometry;
}

export type Decor = ReturnType<typeof createDecor>;

export interface Frame {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
}
const WORLD: Frame = { x: 0, z: 0, turn: 0 };

// Where a point measured from a building stands in the park.
export const placeIn =
    ({ x, z, turn }: Frame) =>
    ([ax, y, az]: Point): Point => [
        x + ax * Math.cos(turn) + az * Math.sin(turn),
        y,
        z - ax * Math.sin(turn) + az * Math.cos(turn),
    ];

// Gathers decorations into one mesh and one cloud of lights, measured from any frame.
export function createDecor({ uniforms }: Pick<Site, 'uniforms'>, seed: number, frame = WORLD) {
    const pieces = createPieces();
    const put: Put = pieces.group(frame.x, frame.z, 1, { turn: frame.turn });
    const [sin, cos] = [Math.sin(frame.turn), Math.cos(frame.turn)];
    const random = createRandom(seed);
    const [places, tints]: [number[], number[]] = [[], []];
    let pieceCount = 0;
    let drifts: Pieces | undefined;
    const add: Put = (...piece) => {
        pieceCount++;
        put(...piece);
    };

    const bulb = ([x, y, z]: Point, colour: string, bright = 1): void => {
        const { r, g, b } = new Color(colour);
        places.push(frame.x + x * cos + z * sin, y, frame.z - x * sin + z * cos);
        tints.push(r * bright, g * bright, b * bright);
    };
    const pickOf = (colours: readonly string[], i: number) => colours[i % colours.length] ?? WARM;

    function star([x, y, z]: Point, size: number, colour = '#f6f3e4'): void {
        for (const turn of [0, Math.PI / 4]) {
            add(new OctahedronGeometry(size).scale(1, 1, 0.3), colour, [x, y, z], (piece) => {
                piece.rotation.z = turn;
            });
        }
        bulb([x, y, z], '#ffffff', 2.4);
    }

    function tree([x, base, z]: Point, shape: Tree): void {
        const { tall, wide, colour = FIR, balls = [RED, GOLD, SILVER], bulbs = MIXED } = shape;
        const tiers = Math.max(3, Math.round(tall * 2.6));
        for (let i = 0; i < tiers; i++) {
            const share = i / tiers;
            const high = (tall / tiers) * 1.7;
            const cone = new ConeGeometry(wide * (1 - share * 0.93), high, 11);
            add(cone, colour, [x, base + share * tall + high / 2, z], (tier) => {
                tier.rotation.y = i;
            });
        }
        const count = Math.round(tall * wide * 420);
        for (let i = 0; i < count; i++) {
            // More of them low down, where the tree is wider
            const up = 1 - Math.sqrt(random());
            const angle = i * 2.39996;
            const out = wide * (1 - up * 0.95) * 0.98 + 0.008;
            const at = [
                x + Math.sin(angle) * out,
                base + 0.04 + up * tall,
                z + Math.cos(angle) * out,
            ] as const;
            if (i % 2 === 0) add(new OctahedronGeometry(0.026), pickOf(balls, i / 2), at);
            else bulb(at, pickOf(bulbs, (i - 1) / 2), 0.9);
        }
        if (shape.spiral) wind([x, base, z], tall, wide, shape.spiral);
        star([x, base + tall * 1.07, z], 0.05 + tall * 0.03, shape.star);
    }

    function wind([x, base, z]: Point, tall: number, wide: number, colour: string): void {
        const steps = Math.round(tall * 40);
        const at = (i: number): Point => {
            const up = i / steps;
            const out = wide * (1 - up * 0.95) + 0.02;
            const angle = up * Math.PI * 9;
            return [x + Math.sin(angle) * out, base + 0.05 + up * tall, z + Math.cos(angle) * out];
        };
        for (let i = 0; i < steps; i++) addTimber(add, colour, at(i), at(i + 1), 0.035);
    }

    // A rope of greenery that hangs between two places, with lights along it.
    function swag(from: Point, to: Point, sag: number, options: Swag = {}): void {
        const { colour = FIR, bulbs = [WARM], thick = 0.035, bows = RED } = options;
        const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
        const steps = Math.max(3, Math.round(long / 0.18));
        const at = (share: number): Point => [
            from[0] + (to[0] - from[0]) * share,
            from[1] + (to[1] - from[1]) * share - sag * 4 * share * (1 - share),
            from[2] + (to[2] - from[2]) * share,
        ];
        for (let i = 0; i < steps; i++)
            addTimber(add, colour, at(i / steps), at((i + 1) / steps), thick);
        const lights = Math.round(long / 0.07);
        for (let i = 0; i <= lights; i++) {
            const [x, y, z] = at(i / lights);
            bulb([x, y - thick * 0.6, z], pickOf(bulbs, i), 0.8);
        }
        if (bows) for (const share of [0, 0.5, 1]) bow(at(share), 0.05, bows);
    }

    function bow([x, y, z]: Point, size: number, colour = RED, turn = 0): void {
        for (const side of [-1, 1]) {
            const out = side * size * 0.7;
            const at = [x + out * Math.cos(turn), y, z - out * Math.sin(turn)] as const;
            add(new OctahedronGeometry(size), colour, at, (loop) => {
                loop.rotation.y = turn;
                loop.scale.set(1, 0.62, 0.62);
            });
        }
    }

    function wreath([x, y, z]: Point, size: number, turn: number, colour = FIR): void {
        const facing = (piece: Object3D) => {
            piece.rotation.y = turn;
        };
        add(new TorusGeometry(size, size * 0.28, 5, 12), colour, [x, y, z], facing);
        around(7, (angle, i) => {
            const across = Math.sin(angle) * size;
            const at = [
                x + across * Math.cos(turn) + Math.sin(turn) * size * 0.25,
                y + Math.cos(angle) * size,
                z - across * Math.sin(turn) + Math.cos(turn) * size * 0.25,
            ] as const;
            bulb(at, pickOf(MIXED, i), 0.7);
        });
        bow([x, y - size, z], size * 0.42, RED, turn);
    }

    function gift([x, base, z]: Point, size: number, colour: string, ribbon: string): void {
        const turn = random() * 3;
        const facing = (piece: Object3D) => {
            piece.rotation.y = turn;
        };
        add(new BoxGeometry(size, size * 0.8, size), colour, [x, base + size * 0.4, z], facing);
        add(
            new BoxGeometry(size * 1.03, size * 0.84, size * 0.18),
            ribbon,
            [x, base + size * 0.41, z],
            facing,
        );
        bow([x, base + size * 0.88, z], size * 0.24, ribbon);
    }

    // One unbroken skin of snow just above some roofs, thin enough on the steep ones to show tiles.
    function snow(roofs: readonly Tile[], lift = 0.014, level = LEVEL): void {
        const [flat, steep]: [number[], number[]] = [[], []];
        const tiles: number[] = [];
        const up = new Vector3();
        for (const roof of roofs) {
            const [a, b, c] = roof;
            up.copy(b).sub(a).cross(c.clone().sub(a)).normalize();
            const thick = Math.abs(up.y) > level;
            up.multiplyScalar(up.y < 0 ? -lift : lift);
            for (const corner of swollen(roof)) {
                (thick ? flat : steep).push(corner.x + up.x, corner.y + up.y, corner.z + up.z);
                if (!thick) tiles.push(roof.tint.r, roof.tint.g, roof.tint.b);
            }
        }
        if (flat.length) add(skin(flat), '#eef4fb', [0, 0, 0]);
        if (!steep.length) return;
        const geometry = skin(steep).setAttribute('color', floats(tiles));
        drifts ??= createPieces({ windowed: true });
        const onto = drifts.group(frame.x, frame.z, 1, { turn: frame.turn });
        onto(geometry, 'painted', [0, 0, 0], undefined, WALL.snowy);
    }

    function pumpkin([x, base, z]: Point, size: number, turn = 0, glows = true): void {
        const facing = (piece: Object3D) => {
            piece.rotation.y = turn;
        };
        const body = new IcosahedronGeometry(size, 1).scale(1.12, 0.86, 1.12);
        add(body, '#e8781c', [x, base + size * 0.82, z], facing);
        add(new CylinderGeometry(size * 0.09, size * 0.16, size * 0.45, 5), '#3f6b4a', [
            x,
            base + size * 1.8,
            z,
        ]);
        const face = (across: number, up: number, wide: number, high: number) => {
            const out = size * 1.02;
            const at = [
                x + across * size * Math.cos(turn) + Math.sin(turn) * out,
                base + size * up,
                z - across * size * Math.sin(turn) + Math.cos(turn) * out,
            ] as const;
            add(new BoxGeometry(wide * size, high * size, size * 0.2), '#ffc21a', at, facing);
            if (glows) bulb(at, '#ffae1a', 1.3);
        };
        face(-0.36, 1.05, 0.28, 0.26);
        face(0.36, 1.05, 0.28, 0.26);
        face(0, 0.56, 0.95, 0.16);
    }

    function build(): Group {
        const group = new Group();
        if (pieceCount) group.add(pieces.build(uniforms));
        if (drifts) group.add(drifts.build(uniforms));
        if (places.length)
            group.add(createGlow(places, tints, { size: 0.15, strength: 0.85 }, uniforms));
        return group;
    }

    return { put: add, bulb, star, tree, swag, bow, wreath, gift, snow, pumpkin, random, build };
}

interface Swag {
    readonly colour?: string;
    readonly bulbs?: readonly string[];
    readonly thick?: number;
    readonly bows?: string | false;
}
