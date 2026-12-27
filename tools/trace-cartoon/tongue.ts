import type { Point } from '../../page/scene/mickey/reel';
import { GRID, SCALE } from './film';
import { outlinesOf } from './figure';
import type { Mask } from './grid';
import { grow, shrink } from './masks';

type Outlines = readonly (readonly Point[])[];

// Half the widest crack to close, in the grid's pixels.
const CRACK = 9;

function maskInside(outlines: Outlines): Mask {
    const mask = new Uint8Array(GRID.width * GRID.height);
    for (let row = 0; row < GRID.height; row++) {
        const y = (row + 0.5) / SCALE;
        const crossings = outlines.flatMap((outline) =>
            outline.flatMap(([ax, ay], i) => {
                const [bx, by] = outline[(i + 1) % outline.length] ?? [ax, ay];
                return ay > y === by > y ? [] : [ax + ((y - ay) / (by - ay)) * (bx - ax)];
            }),
        );
        crossings.sort((a, b) => a - b);
        for (let i = 0; i + 1 < crossings.length; i += 2) {
            const from = Math.ceil((crossings[i] ?? 0) * SCALE - 0.5);
            const to = Math.floor((crossings[i + 1] ?? 0) * SCALE - 0.5);
            if (to >= from) mask.fill(1, row * GRID.width + from, row * GRID.width + to + 1);
        }
    }
    return mask;
}

// The film's grain broke his tongue into different pieces in each drawing.
export function joinedTongue(pieces: Outlines, face: Outlines): Outlines {
    if (!pieces.length) return pieces;
    const joined = shrink(grow(maskInside(pieces), GRID, CRACK), GRID, CRACK);
    const lips = grow(maskInside(face), GRID, 3);
    for (let k = 0; k < joined.length; k++) if (lips[k]) joined[k] = 0;
    const even = grow(shrink(joined, GRID, 2), GRID, 2);
    return outlinesOf(even, 2, 60);
}
