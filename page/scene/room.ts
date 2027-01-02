import {
    BufferAttribute,
    BufferGeometry,
    Color,
    DoubleSide,
    Mesh,
    MeshBasicMaterial,
    Vector3,
    type ColorRepresentation,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { createPieces, type Put } from './pieces';
import type { Room } from './ride-path';
import { noise } from './rock-shapes';

const GAP = 0.14;
// How far a room goes on past the track that is in it, for guests who look ahead or back.
const BEYOND = 3;
// Lamps are given as they would look in the open, and eyes get used to the dark.
const DAZZLE = 2.4;

export interface Lamp {
    readonly colour: ColorRepresentation;
    // How far its light carries.
    readonly reach: number;
    readonly power?: number;
}

type Paint = (along: number, aside: number, up: number) => ColorRepresentation;
// The cross-section of a wall, from one side to the other, with the right of the track positive.
export type Section = readonly (readonly [aside: number, up: number])[];

export interface Wall {
    readonly section: Section;
    readonly paint: Paint;
    readonly from?: number;
    readonly to?: number;
    // How far its points stray, for rock.
    readonly rough?: number;
    // Shines by itself instead of waiting for a lamp, like a painted sky behind a stage.
    readonly shines?: true;
}

// What a room is dressed with, all of it placed by how far along the track it is.
export interface Stage {
    readonly length: number;
    // Puts things beside the track that face it, with their own right along it.
    place(along: number, aside: number, up?: number, scale?: number, turn?: number): Put;
    // The same for things that shine.
    glow(along: number, aside: number, up?: number, scale?: number, turn?: number): Put;
    wall(wall: Wall): void;
    lamp(along: number, aside: number, up: number, lamp: Lamp): void;
}

export interface Dress {
    readonly ambient: ColorRepresentation;
    readonly build: (stage: Stage) => void;
}

interface Light extends Required<Lamp> {
    readonly at: Vector3;
}

// Paints the light of the lamps into the corners of everything, which costs nothing to draw.
function lit(geometry: BufferGeometry, ambient: Color, lights: readonly Light[]): BufferGeometry {
    const [position, normal, colour] = ['position', 'normal', 'color'].map((name) =>
        geometry.getAttribute(name),
    );
    if (!position || !normal || !colour) return geometry;
    const [at, out, toLamp] = [new Vector3(), new Vector3(), new Vector3()];
    const [sum, lamp] = [new Color(), new Color()];
    for (let i = 0; i < position.count; i++) {
        at.fromBufferAttribute(position, i);
        out.fromBufferAttribute(normal, i);
        sum.copy(ambient).multiplyScalar(1.5 + 0.7 * Math.abs(out.y));
        for (const light of lights) {
            const away = toLamp.copy(light.at).sub(at).length();
            if (away > light.reach) continue;
            const facing = 0.35 + 0.65 * Math.abs(toLamp.dot(out) / (away || 1));
            const fall = DAZZLE * (1 - away / light.reach) ** 1.6;
            sum.add(lamp.set(light.colour).multiplyScalar(light.power * fall * facing));
        }
        colour.setXYZ(i, colour.getX(i) * sum.r, colour.getY(i) * sum.g, colour.getZ(i) * sum.b);
    }
    return geometry;
}

// Finds places beside the track of one room.
export function createFrame({ curve, length, from, to }: Room) {
    const [at, ahead] = [new Vector3(), new Vector3()];
    const shareAt = (along: number) => {
        const share = (from + along) / length;
        return curve.closed ? ((share % 1) + 1) % 1 : Math.min(1, Math.max(0, share));
    };
    const long = to - from;
    // The level direction of travel there, as a turn of the local z-axis.
    const headingAt = (along: number): number => {
        curve.getTangentAt(shareAt(Math.min(long, Math.max(0, along))), ahead);
        return Math.atan2(ahead.x, ahead.z);
    };
    return {
        length: long,
        headingAt,
        // Past either end of the room it goes straight on.
        spotAt(along: number, aside: number, up: number): Vector3 {
            const within = Math.min(long, Math.max(0, along));
            const heading = headingAt(within);
            const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
            curve.getPointAt(shareAt(within), at);
            const past = along - within;
            return new Vector3(
                at.x - cos * aside + sin * past,
                at.y + up,
                at.z + sin * aside + cos * past,
            );
        },
    };
}
type Frame = ReturnType<typeof createFrame>;

function wallShape(frame: Frame, wall: Wall): BufferGeometry {
    const { section, paint, from = -BEYOND, to = frame.length + BEYOND, rough = 0 } = wall;
    const count = Math.max(1, Math.round((to - from) / GAP));
    const rings = Array.from({ length: count + 1 }, (_, i) => {
        const along = from + ((to - from) * i) / count;
        return section.map(([aside, up], k) => {
            const stray = 1 + rough * (noise(i * 1.7 + from, k) - 0.35);
            return { at: frame.spotAt(along, aside * stray, up * stray), along, aside, up };
        });
    });
    const [points, colours]: [Vector3[], number[]] = [[], []];
    const colour = new Color();
    rings.slice(1).forEach((far, i) => {
        const near = rings[i] ?? far;
        near.slice(1).forEach((b, k) => {
            const [a, c, d] = [near[k], far[k + 1], far[k]];
            if (!a || !c || !d) return;
            for (const corner of [a, b, c, a, c, d]) {
                points.push(corner.at);
                colour
                    .set(paint(corner.along, corner.aside, corner.up))
                    .toArray(colours, colours.length);
            }
        });
    });
    const geometry = new BufferGeometry().setFromPoints(points);
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
    geometry.computeVertexNormals();
    return geometry;
}

const joined = (...shapes: readonly (BufferGeometry | undefined)[]): BufferGeometry =>
    mergeGeometries(
        shapes.flatMap((shape) => (shape ? [shape.index ? shape.toNonIndexed() : shape] : [])),
    );

export function buildRoom(room: Room, { ambient, build }: Dress): Mesh {
    const frame = createFrame(room);
    const [things, shining] = [createPieces(), createPieces()];
    const walls: BufferGeometry[] = [];
    const skies: BufferGeometry[] = [];
    const lights: Light[] = [];
    const placing =
        (pieces: typeof things): Stage['place'] =>
        (along, aside, up = 0, scale = 1, turn = 0) => {
            const { x, y, z } = frame.spotAt(along, aside, up);
            const facing = frame.headingAt(along) + (aside < 0 ? -1 : 1) * (Math.PI / 2) + turn;
            return pieces.group(x, z, scale, { turn: facing, base: y });
        };
    build({
        length: frame.length,
        place: placing(things),
        glow: placing(shining),
        wall: (wall) => void (wall.shines ? skies : walls).push(wallShape(frame, wall)),
        lamp: (along, aside, up, { colour, reach, power = 1 }) =>
            void lights.push({ at: frame.spotAt(along, aside, up), colour, reach, power }),
    });
    const matte = lit(joined(things.merged(), ...walls), new Color(ambient), lights);
    const whole = joined(matte, shining.merged(), ...skies);
    const mesh = new Mesh(
        whole,
        new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false }),
    );
    mesh.frustumCulled = false;
    return mesh;
}
