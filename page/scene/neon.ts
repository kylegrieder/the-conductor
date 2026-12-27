import { WALL } from './architecture';
import type { Put } from './pieces';
import { addTimber, type Line } from './timber';

// Glass tubes along a line, which light up at night in their own colour.
export function addNeon(put: Put, colour: string, line: Line, thick = 0.016): void {
    line.slice(1).forEach((to, i) => {
        const from = line[i];
        if (from) addTimber(put, colour, from, to, thick, thick, WALL.neon);
    });
}
