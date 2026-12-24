import { Box3, type BufferGeometry, type Mesh, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';

import { createUniforms } from '../page/scene/materials';
import { createPieces } from '../page/scene/pieces';
import { addRow, type Front, type Row } from '../page/scene/storefronts';

const plain: Front = { name: 'Shop', width: 1, storeys: 2, wall: '#c98a6f', trim: '#fff8e8' };
const west: Row = { from: [0, 0], to: [0, -4], depth: 1, fronts: [plain, { ...plain, width: 3 }] };

function build(row: Row): Object3D {
    const pieces = createPieces({ windowed: true });
    addRow(pieces, row);
    return pieces.build(createUniforms());
}
const boxOf = (row: Row) => new Box3().setFromObject(build(row));
const triangles = (object: Object3D) => {
    let count = 0;
    object.traverse((node) => {
        const geometry = (node as Mesh).geometry as BufferGeometry | undefined;
        count += (geometry?.getAttribute('position').count ?? 0) / 3;
    });
    return count;
};

describe('a row of storefronts', () => {
    it('fills the street line from end to end', () => {
        const box = boxOf(west);
        expect(box.max.z).toBeCloseTo(0, 0);
        expect(box.min.z).toBeCloseTo(-4, 0);
    });

    it('stands behind the line, with only trimmings in front of it', () => {
        const box = boxOf(west);
        // Walking north, this row is on the left, so its shops face east.
        expect(box.min.x).toBeCloseTo(-1, 0);
        expect(box.max.x).toBeLessThan(0.3);
        const east = boxOf({ ...west, side: 'right' });
        expect(east.max.x).toBeCloseTo(1, 0);
        expect(east.min.x).toBeGreaterThan(-0.3);
    });

    it('grows with its storeys', () => {
        const tall = { ...west, fronts: [{ ...plain, storeys: 3 }] };
        expect(boxOf(tall).max.y).toBeGreaterThan(boxOf(west).max.y + 0.3);
    });

    it('raises a turret above the roof', () => {
        const turret = { at: 'end', top: 'cone', colour: '#556677' } as const;
        const turreted = { ...west, fronts: [{ ...plain, turret }] };
        expect(boxOf(turreted).max.y).toBeGreaterThan(boxOf(west).max.y + 0.4);
    });

    it('stays cheap to draw', () => {
        const busy: Front = {
            ...plain,
            roof: { kind: 'mansard', colour: '#556677' },
            crown: 'pediment',
            awning: ['#b8322a', '#ffffff'],
            bays: 2,
            turret: { at: 'start', top: 'dome', colour: '#556677' },
        };
        expect(triangles(build({ ...west, fronts: [busy] }))).toBeLessThan(900);
    });
});
