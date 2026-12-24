import { BufferGeometry, Float32BufferAttribute, Mesh, Vector2 } from 'three';

import type { ResortMap, Street, StreetKind } from '../map/types';
import { litMaterial, type Uniforms } from './materials';
import { points } from './outline';

export const LANE = 0.35;
const SHARPEST = 0.4;
// Bigger roads lie on top, because two at the same height would flicker where they cross.
const HEIGHT: Readonly<Record<StreetKind, number>> = { street: 0.03, avenue: 0.045, freeway: 0.06 };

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

function addRibbon({ position, wall, index }: Ribbon, street: Street): void {
    const line = points(street.line);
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
            position.push(edge?.x ?? 0, HEIGHT[street.kind], edge?.y ?? 0);
            wall.push(across, along, lanes);
        }
        if (i < line.length - 1) {
            index.push(first, first + 2, first + 1, first + 1, first + 2, first + 3);
        }
    });
}

export function createStreets(map: Pick<ResortMap, 'streets'>, uniforms: Uniforms): Mesh {
    const ribbon: Ribbon = { position: [], wall: [], index: [] };
    map.streets.forEach((street) => addRibbon(ribbon, street));
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(ribbon.position, 3));
    geometry.setAttribute('wall', new Float32BufferAttribute(ribbon.wall, 3));
    const up = ribbon.position.map((_, i) => (i % 3 === 1 ? 1 : 0));
    geometry.setAttribute('normal', new Float32BufferAttribute(up, 3));
    geometry.setIndex(ribbon.index);
    const material = litMaterial(uniforms, { surface: 'road', colour: '#8b8d92' });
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
