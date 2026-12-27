import { BufferGeometry, Float32BufferAttribute, Mesh, Vector2 } from 'three';

import type { ResortMap, Street, StreetKind } from '../map/types';
import { litMaterial, type Uniforms } from './materials';
import { points, segments } from './outline';
import { bendsBetween, sunkAt } from './underpass';

export const LANE = 0.35;
const SHARPEST = 0.4;
// Bigger roads lie on top, because two at the same height would flicker where they cross.
const HEIGHT: Readonly<Record<StreetKind, number>> = { street: 0.03, avenue: 0.045, freeway: 0.06 };

const ORDER_STEP = 0.0005;
const BRIDGE = { height: 0.5, flat: 2.5, ramp: 8 } as const;
const PIECE = 2;

export type Rise = (x: number, z: number) => number;

function meeting(a: Vector2, b: Vector2, c: Vector2, d: Vector2): Vector2 | null {
    const [along, across] = [b.clone().sub(a), d.clone().sub(c)];
    const turn = along.cross(across);
    if (Math.abs(turn) < 1e-9) return null;
    const gap = c.clone().sub(a);
    const [t, u] = [gap.cross(across) / turn, gap.cross(along) / turn];
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return a.clone().addScaledVector(along, t);
}

type Crossed = Pick<ResortMap, 'streets'> & Partial<Pick<ResortMap, 'surroundings'>>;

// Every street that meets the freeway or the trams' road here really crosses it on a bridge.
export function bridges({ streets, surroundings }: Crossed): Rise {
    const parts = (freeway: boolean) =>
        streets
            .filter(({ kind }) => (kind === 'freeway') === freeway)
            .flatMap(({ line }) => segments(line));
    const below = [...parts(true), ...segments(surroundings?.tramway ?? [])];
    const crossings = parts(false).flatMap(([a, b]) =>
        below.flatMap(([c, d]) => meeting(a, b, c, d) ?? []),
    );
    return (x, z) => {
        const away = Math.min(...crossings.map((at) => Math.hypot(at.x - x, at.y - z)));
        const share = Math.min(Math.max(1 - (away - BRIDGE.flat) / BRIDGE.ramp, 0), 1);
        return BRIDGE.height * share * share * (3 - 2 * share) - sunkAt(x, z);
    };
}

// Cut into short pieces, so a street can bend up over a bridge.
function pieces(line: readonly Vector2[]): Vector2[] {
    return line.flatMap((from, i) => {
        const to = line[i + 1];
        if (!to) return [from];
        const steps = Math.max(Math.ceil(from.distanceTo(to) / PIECE), 1);
        const even = Array.from({ length: steps }, (_, step) =>
            from.clone().lerp(to, step / steps),
        );
        return [...even, ...bendsBetween(from, to)].toSorted(
            (a, b) => a.distanceTo(from) - b.distanceTo(from),
        );
    });
}

const leftOf = (from: Vector2, to: Vector2) =>
    new Vector2(to.y - from.y, from.x - to.x).normalize();

// Moves a line sideways, with positive values to the right of the way it runs.
export function beside(line: readonly Vector2[], shift: number): Vector2[] {
    return line.map((point, i) => {
        const [before, after] = [line[i - 1], line[i + 1]];
        const a = leftOf(before ?? point, before ? point : (after ?? point));
        const b = after ? leftOf(point, after) : a;
        const middle = a.clone().add(b).normalize();
        const reach = shift / Math.max(middle.dot(b), SHARPEST);
        return point.clone().addScaledVector(middle, -reach);
    });
}

interface Ribbon {
    readonly position: number[];
    readonly wall: number[];
    readonly index: number[];
}

function addRibbon({ position, wall, index }: Ribbon, street: Street, height: Rise): void {
    const line = street.kind === 'freeway' ? points(street.line) : pieces(points(street.line));
    const half = (street.lanes * LANE) / 2;
    const [left, right] = [beside(line, -half), beside(line, half)];
    const lanes = street.oneWay ? street.lanes : -street.lanes;
    let along = 0;
    line.forEach((point, i) => {
        along += i ? point.distanceTo(line[i - 1] ?? point) : 0;
        const first = position.length / 3;
        for (const [edge, across] of [
            [left[i], 0],
            [right[i], street.lanes],
        ] as const) {
            position.push(edge?.x ?? 0, height(point.x, point.y), edge?.y ?? 0);
            wall.push(across, along, lanes);
        }
        if (i < line.length - 1) {
            index.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
        }
    });
}

export function createStreets(map: Crossed, uniforms: Uniforms): Mesh {
    const ribbon: Ribbon = { position: [], wall: [], index: [] };
    const rise = bridges(map);
    map.streets.forEach((street, order) => {
        const base = HEIGHT[street.kind] + order * ORDER_STEP;
        const isFreeway = street.kind === 'freeway';
        addRibbon(ribbon, street, (x, z) => base + (isFreeway ? 0 : rise(x, z)));
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(ribbon.position, 3));
    geometry.setAttribute('wall', new Float32BufferAttribute(ribbon.wall, 3));
    const up = ribbon.position.map((_, i) => (i % 3 === 1 ? 1 : 0));
    geometry.setAttribute('normal', new Float32BufferAttribute(up, 3));
    geometry.setIndex(ribbon.index);
    const material = litMaterial(uniforms, { surface: 'road', colour: '#66686d' });
    // Keeps the road in front of the ground it lies on, even from far away.
    Object.assign(material, {
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
    });
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    return mesh;
}
