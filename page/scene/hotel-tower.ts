import { addBox, type Span } from './boxes';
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
    readonly roof?: string;
    // Beams that run across an open roof, and stand in for its lift housing.
    readonly beams?: number;
    // What stands on the roof, where it is known.
    readonly top?: (put: Put, height: number) => void;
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
    const roof = tower.roof ?? ROOF;
    addBox(put, roof, [-rooms, rooms], [height + 0.06, height + 0.1], [-face + 0.06, face - 0.06]);
    if (tower.beams) addBeams(put, tower, tower.beams);
    else if (tower.top) tower.top(put, height);
    else addHousings(put, tower);
    return put;
}

function addBeams(put: Put, { length, height, depth, ends }: Tower, count: number): void {
    const [half, face] = [length / 2 - END, depth / 2 - 0.06];
    const up: Span = [height + 0.1, height + 0.2];
    for (let i = 1; i < count; i++) {
        const along = -half + (i / count) * half * 2;
        addBox(put, ends, [along - 0.035, along + 0.035], up, [-face, face]);
    }
    for (const side of [-0.42, 0.42]) {
        const z = side * face;
        addBox(put, ends, [-half, half], [up[0], up[1] - 0.02], [z - 0.03, z + 0.03]);
        for (let i = 0; i < count; i += 2) {
            const along = -half + ((i + 0.5) / count) * half * 2;
            addBox(
                put,
                '#a9b0ae',
                [along - 0.2, along + 0.2],
                [up[0], up[0] + 0.12],
                [z - 0.2, z + 0.2],
            );
        }
    }
}

function addHousings(put: Put, { length, height, depth, ends }: Tower): void {
    const [half, face] = [length / 2, depth / 2];
    // Lift housings and plant rooms on the roof
    addBox(put, ends, [-half * 0.42, half * 0.3], [height, height + 0.34], [-face / 2, face / 2]);
    addBox(
        put,
        '#a7a59e',
        [half * 0.42, half * 0.6],
        [height, height + 0.22],
        [-face / 2, face / 3],
    );
}
