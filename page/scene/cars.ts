import {
    BoxGeometry,
    BufferGeometry,
    Color,
    Float32BufferAttribute,
    InstancedMesh,
    Matrix4,
    Vector3,
    type Vector2,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import type { Traffic } from '../../shared/traffic';
import type { ResortMap, Street, StreetKind } from '../map/types';
import { busStreet } from './bus-line';
import { litMaterial, type Uniforms } from './materials';
import { points } from './outline';
import { between, pick, type Random } from './random';
import { LEVELS } from './quality';
import { beside, bridges, LANE, type Rise } from './streets';

export const CAR_LENGTH = 0.62;
const SPACING = 2.4;
const JITTER = 1.2;
const LIFT = 0.075;
const FADE = 5;
const SPEED: Readonly<Record<StreetKind, number>> = { freeway: 2.7, avenue: 1.5, street: 1 };
const PAINT = [
    '#e9e9e6',
    '#e9e9e6',
    '#c4c7ca',
    '#8d9196',
    '#3a3d42',
    '#1f2124',
    '#8c1f1c',
    '#234a7d',
] as const;

export interface Lane {
    readonly line: readonly Vector2[];
    // How far along the lane each corner is.
    readonly ends: readonly number[];
    readonly length: number;
    readonly speed: number;
    readonly rise: Rise;
}
export interface Car {
    readonly lane: Lane;
    readonly offset: number;
}
export interface Cars {
    readonly object: InstancedMesh;
    setLimit(cars: number): void;
    setTraffic(traffic: Traffic): void;
    move(seconds: number): void;
    // Puts every car where it is once traffic has gone so far.
    place(gone: number): void;
}

function laneAlong(line: readonly Vector2[], speed: number, rise: Rise): Lane {
    let length = 0;
    const ends = line.map((point, i) => (length += i ? point.distanceTo(line[i - 1] ?? point) : 0));
    return { line, ends, length, speed, rise };
}

const level: Rise = () => 0;

export function lanesOf(
    { kind, lanes, oneWay, line }: Street,
    rise: Rise = level,
): readonly Lane[] {
    const middle = points(line);
    return Array.from({ length: lanes }, (_, i) => {
        const shift = (i - (lanes - 1) / 2) * LANE;
        const speed = SPEED[kind] * (1.08 - 0.05 * i);
        const against = !oneWay && shift < 0;
        const side = beside(middle, shift);
        return laneAlong(against ? side.toReversed() : side, speed, rise);
    });
}

// Cars in one lane share a speed, so evenly spread cars can never meet.
export function fleetOf(lanes: readonly Lane[], random: Random): readonly Car[] {
    const cars = lanes.flatMap((lane) => {
        const count = Math.floor(lane.length / SPACING);
        return Array.from({ length: count }, (_, i) => {
            const offset = (i * lane.length) / count + between(random, 0, JITTER);
            return { lane, offset, order: random() };
        });
    });
    // Shuffled, so any number of them taken from the front is spread over every street.
    return cars.toSorted((a, b) => a.order - b.order);
}

export function box(
    size: readonly [number, number, number],
    at: readonly [number, number, number],
) {
    return new BoxGeometry(...size).translate(...at);
}

export function carPart(shape: BufferGeometry, lamp: number, shade: number): BufferGeometry {
    const { count } = shape.getAttribute('position');
    const fill = (value: readonly number[]) =>
        new Float32BufferAttribute(Array.from({ length: count }, () => value).flat(), 3);
    shape.setAttribute('wall', fill([lamp, 0, 0]));
    shape.setAttribute('color', fill([shade, shade, shade]));
    return shape;
}

export function joined(parts: readonly BufferGeometry[]): BufferGeometry {
    const shape = mergeGeometries([...parts]);
    if (!shape) throw new Error('The parts of a car did not fit together');
    return shape;
}

// Dark glass under the painted colour, which is all that shows of a parked car.
export const carBody = (): BufferGeometry =>
    joined([
        carPart(box([0.26, 0.1, CAR_LENGTH], [0, 0.08, 0]), 0, 1),
        carPart(box([0.22, 0.08, 0.32], [0, 0.17, -0.04]), 0, 0.14),
    ]);

// Facing +z, with lamps marked for the material.
function carShape(): BufferGeometry {
    const lamps = (z: number, lamp: number) =>
        [-0.09, 0.09].map((x) => carPart(box([0.06, 0.045, 0.02], [x, 0.095, z]), lamp, 1));
    return joined([carBody(), ...lamps(CAR_LENGTH / 2, 1), ...lamps(-CAR_LENGTH / 2, 2)]);
}

// Cars grow in and shrink away at the ends of a street, some of which are in view.
export function sizeAt({ length }: Pick<Lane, 'length'>, along: number): number {
    return Math.min(Math.max(Math.min(along, length - along) / FADE, 0), 1);
}

function placeOn(lane: Lane, along: number, matrix: Matrix4): void {
    const { line, ends, length, rise } = lane;
    const at = ((along % length) + length) % length;
    const next = Math.max(
        ends.findIndex((end) => end >= at),
        1,
    );
    const [from, to] = [line[next - 1], line[next]];
    if (!from || !to) return;
    const [start, end] = [ends[next - 1] ?? 0, ends[next] ?? 0];
    const share = end > start ? (at - start) / (end - start) : 0;
    const turn = Math.atan2(to.x - from.x, to.y - from.y);
    const [x, z] = [from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share];
    const size = Math.max(sizeAt(lane, at), 0.001);
    matrix.makeRotationY(turn).scale(new Vector3(size, size, size));
    matrix.setPosition(x, LIFT + rise(x, z), z);
}

export function createCars(
    map: Pick<ResortMap, 'streets'>,
    uniforms: Uniforms,
    random: Random,
): Cars {
    const rise = bridges(map);
    const busy = busStreet(map);
    const taken = new Set<Lane | undefined>();
    const lanes = map.streets.flatMap((street) => {
        const own = lanesOf(street, street.kind === 'freeway' ? level : rise);
        // Buses have the kerb lane past the resort to themselves, as part of it really is marked.
        if (street === busy) taken.add(own.at(-1));
        return own;
    });
    const cars = fleetOf(lanes, random)
        .filter(({ lane }) => !taken.has(lane))
        .slice(0, LEVELS.high.cars);
    const material = litMaterial(uniforms, { surface: 'car', vertexColors: true });
    const mesh = new InstancedMesh(carShape(), material, cars.length);
    cars.forEach((_, i) => mesh.setColorAt(i, new Color(pick(random, PAINT))));
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    const matrix = new Matrix4();
    let limit = cars.length;
    let traffic: Traffic = { level: 0, pace: 1 };
    let travelled = 0;

    function count(): void {
        mesh.count = Math.round(Math.min(limit, cars.length) * traffic.level);
    }

    function move(seconds: number): void {
        travelled += seconds * traffic.pace;
        for (let i = 0; i < mesh.count; i++) {
            const car = cars[i];
            if (!car) continue;
            placeOn(car.lane, car.offset + travelled * car.lane.speed, matrix);
            mesh.setMatrixAt(i, matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
    }

    return {
        object: mesh,
        move,
        place(gone) {
            travelled = gone;
            move(0);
        },
        setLimit(next) {
            limit = next;
            count();
            move(0);
        },
        setTraffic(next) {
            traffic = next;
            count();
            move(0);
        },
    };
}
