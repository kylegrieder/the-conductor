import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { addBox } from '../page/scene/boxes';
import { BAKERY, BREAD_TOWER, GATE_HOUSE } from '../page/scene/fransokyo-street';
import type { Pieces } from '../page/scene/pieces';
import { addSanFransokyo } from '../page/scene/san-fransokyo';
import { flickering, floating, partsOf } from './parts';

// Slivers of the mapped buildings that hold the pieces fixed to them.
function addMappedWalls(pieces: Pieces): void {
    const wall = '#ffffff';
    for (const [x, z] of [
        [BREAD_TOWER.x, BREAD_TOWER.z],
        [-10.75, 35.35],
    ] as const)
        addBox(pieces.group(x, z), wall, [-0.2, 0.2], [0, 1.6], [-0.2, 0.2]);
    const street = pieces.group(GATE_HOUSE.x, GATE_HOUSE.z, 1, { turn: GATE_HOUSE.turn });
    addBox(street, wall, [-0.34, -0.31], [0, 1.4], [0.2, 1.4]);
    addBox(street, wall, [0.39, 0.42], [0, 1.4], [0.2, 1.4]);
    for (const at of [-0.56, 0.56])
        addBox(street, wall, [at - 0.02, at + 0.02], [0, 1.4], [-0.4, 0.2]);
    const front = pieces.group(BAKERY.x, BAKERY.z, 1, { turn: BAKERY.turn });
    addBox(front, wall, [-0.75, 0.75], [0, 1.4], [-0.05, 0]);
}

describe('the models of San Fransokyo Square', () => {
    it('have no part that hangs in mid-air', () => {
        const parts = partsOf((pieces) => {
            addSanFransokyo(pieces);
            addMappedWalls(pieces);
        });
        const spots = floating(parts).map(({ box }) =>
            box
                .getCenter(new Vector3())
                .toArray()
                .map((n) => +n.toFixed(2)),
        );
        expect(spots).toEqual([]);
    });

    it('have no two colours in one plane', () => {
        expect(flickering(partsOf(addSanFransokyo), 0.02)).toEqual([]);
    });
});
