import { addBox } from './boxes';
import type { Pieces, Put } from './pieces';

export interface Tower {
    readonly x: number;
    readonly z: number;
    readonly turn: number;
    // Along its rooms, up, and from one face to the other.
    readonly length: number;
    readonly height: number;
    readonly depth: number;
    readonly floors: number;
    readonly bays: number;
    readonly glass: string;
    readonly frame: string;
    readonly ends: string;
    readonly crown: string;
}

const END = 0.16;
const ROOF = '#c2bfb6';

// A slab of rooms: dark glass behind a grid of balconies and fins, between two blank end walls.
export function addTower(pieces: Pieces, tower: Tower): Put {
    const { x, z, turn, length, height, depth, floors, bays, glass, frame, ends, crown } = tower;
    const put = pieces.group(x, z, 1, { turn });
    const [half, face] = [length / 2, depth / 2];
    const rooms = half - END;
    const storey = height / floors;
    addBox(put, glass, [-rooms, rooms], [0, height], [-face + 0.09, face - 0.09], {
        bay: (rooms * 2) / bays,
        storey,
    });
    for (let floor = 1; floor < floors; floor++) {
        const up = floor * storey;
        addBox(put, frame, [-rooms, rooms], [up - 0.015, up + 0.045], [-face, face]);
    }
    for (let bay = 1; bay < bays; bay++) {
        const along = -rooms + (bay / bays) * rooms * 2;
        const reach = face + 0.02;
        addBox(put, ends, [along - 0.012, along + 0.012], [0, height], [-reach, reach]);
    }
    for (const side of [-1, 1]) {
        const middle = side * (half - END / 2);
        const wide = END / 2 + 0.01;
        const reach = face + 0.05;
        addBox(put, ends, [middle - wide, middle + wide], [0, height + 0.14], [-reach, reach]);
    }
    addBox(
        put,
        crown,
        [-rooms, rooms],
        [height - 0.16, height + 0.08],
        [-face - 0.03, face + 0.03],
    );
    addBox(put, ROOF, [-rooms, rooms], [height + 0.06, height + 0.1], [-face + 0.06, face - 0.06]);
    // Lift housings and plant rooms on the roof
    addBox(put, ends, [-half * 0.42, half * 0.3], [height, height + 0.34], [-face / 2, face / 2]);
    addBox(
        put,
        '#a7a59e',
        [half * 0.42, half * 0.6],
        [height, height + 0.22],
        [-face / 2, face / 3],
    );
    return put;
}
