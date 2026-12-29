import {
    BackSide,
    DoubleSide,
    InstancedMesh,
    Matrix4,
    Mesh,
    type BufferGeometry,
    type Object3D,
} from 'three';

import type { ResortMap } from '../map/types';
import { whirlTops } from './whirling-rides';

// Rides whose ring needs lifting over the roofs or the coaster's track around it.
const LIFTED: ReadonlyMap<string, number> = new Map([
    ['86ab3069-110d-49c5-a7e7-29ddf28695a6', 0.85],
    ['5d07a2b1-49ca-4de7-9d32-6d08edf69b08', 1.2],
    ['f44a5072-3cda-4c7c-8574-33ad09d16cca', 1.4],
]);
const CELL = 4;
const cellOf = (x: number, z: number) => (Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL);

interface Foot {
    readonly x: number;
    readonly z: number;
    top: number;
}
type Filed = ReadonlyMap<number, readonly Foot[]>;

function fileFeet(feet: readonly Foot[]): Filed {
    const filed = new Map<number, Foot[]>();
    for (const foot of feet) {
        const cell = cellOf(foot.x, foot.z);
        const list = filed.get(cell);
        if (list) list.push(foot);
        else filed.set(cell, [foot]);
    }
    return filed;
}

// Where every corner of a shape stands in the park, as x, y and z in turn.
function placedCorners(geometry: BufferGeometry, { elements: m }: Matrix4): Float64Array {
    const position = geometry.getAttribute('position');
    const corners = new Float64Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
        const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
        for (let axis = 0; axis < 3; axis++) {
            corners[i * 3 + axis] =
                (m[axis] ?? 0) * x +
                (m[axis + 4] ?? 0) * y +
                (m[axis + 8] ?? 0) * z +
                (m[axis + 12] ?? 0);
        }
    }
    return corners;
}

// Raises each foot to the triangle over it, if there is one and it is higher than any before.
function raise(
    filed: Filed,
    corners: Float64Array,
    order: ArrayLike<number> | undefined,
    facing: number,
) {
    const count = order?.length ?? corners.length / 3;
    const at = (i: number) => (order?.[i] ?? i) * 3;
    for (let i = 0; i + 2 < count; i += 3) {
        const [a, b, c] = [at(i), at(i + 1), at(i + 2)];
        const [ax = 0, az = 0] = [corners[a], corners[a + 2]];
        const [bx = 0, bz = 0] = [corners[b], corners[b + 2]];
        const [cx = 0, cz = 0] = [corners[c], corners[c + 2]];
        const area = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        if (area === 0 || area * facing < 0) continue;
        const [west, east] = [Math.min(ax, bx, cx), Math.max(ax, bx, cx)];
        const [north, south] = [Math.min(az, bz, cz), Math.max(az, bz, cz)];
        for (let x = Math.floor(west / CELL); x <= Math.floor(east / CELL); x++) {
            for (let z = Math.floor(north / CELL); z <= Math.floor(south / CELL); z++) {
                for (const foot of filed.get(cellOf(x * CELL, z * CELL)) ?? []) {
                    const [px, pz] = [foot.x, foot.z];
                    const v = ((pz - az) * (cx - ax) - (px - ax) * (cz - az)) / area;
                    const w = ((bz - az) * (px - ax) - (bx - ax) * (pz - az)) / area;
                    if (v < 0 || w < 0 || v + w > 1) continue;
                    const [ay = 0, by = 0, cy = 0] = [
                        corners[a + 1],
                        corners[b + 1],
                        corners[c + 1],
                    ];
                    foot.top = Math.max(foot.top, ay + (by - ay) * v + (cy - ay) * w);
                }
            }
        }
    }
}

// Which way round the triangles that can be seen from above run, or 0 when either way will do.
function facingOf({ material }: Mesh): number {
    const sides = [material].flat().map(({ side }) => side);
    if (sides.includes(DoubleSide)) return 0;
    return sides.includes(BackSide) ? -1 : 1;
}

function raiseOver(filed: Filed, mesh: Mesh): void {
    const { geometry, matrixWorld } = mesh;
    const facing = facingOf(mesh);
    const add = (matrix: Matrix4) => {
        // A mirrored shape has all of its triangles running the other way.
        const turned = matrix.determinant() < 0 ? -facing : facing;
        raise(filed, placedCorners(geometry, matrix), geometry.index?.array, turned);
    };
    if (!(mesh instanceof InstancedMesh)) return add(matrixWorld);
    const matrix = new Matrix4();
    for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        add(matrix.premultiply(matrixWorld));
    }
}

// The height of whatever stands at each ride, so a column can rise from its top and be seen whole.
export function footings(map: ResortMap, solids: readonly Object3D[]): ReadonlyMap<string, number> {
    const whirling = whirlTops();
    const feet = map.rides.map(({ id, x, z }) => ({
        id,
        x,
        z,
        top: LIFTED.get(id) ?? whirling.get(id) ?? 0,
    }));
    const filed = fileFeet(feet);
    for (const solid of solids) {
        solid.updateMatrixWorld(true);
        solid.traverse((part) => {
            if (part instanceof Mesh) raiseOver(filed, part);
        });
    }
    return new Map(feet.map(({ id, top }) => [id, top]));
}
