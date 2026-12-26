import type { extent } from './outline';

type Box = ReturnType<typeof extent>;
const CELL = 2;

// Files things by where they lie, so that a walk asks only about the few that it passes.
export function filedBoxes<T extends { readonly box: Box }>(
    things: readonly T[],
    margin: (thing: T) => number = () => 0,
): (west: number, east: number, north: number, south: number) => readonly T[] {
    const cells = new Map<number, Map<number, T[]>>();
    const over = (from: number, to: number, visit: (cell: number) => void) => {
        for (let cell = Math.floor(from / CELL); cell <= Math.floor(to / CELL); cell++) visit(cell);
    };
    for (const thing of things) {
        const { x0, x1, z0, z1 } = thing.box;
        const room = margin(thing);
        over(x0 - room, x1 + room, (column) => {
            const rows = cells.get(column) ?? new Map<number, T[]>();
            cells.set(column, rows);
            over(z0 - room, z1 + room, (row) => {
                rows.set(row, [...(rows.get(row) ?? []), thing]);
            });
        });
    }
    return (west, east, north, south) => {
        const found = new Set<T>();
        over(west, east, (column) => {
            const rows = cells.get(column);
            if (!rows) return;
            over(north, south, (row) => rows.get(row)?.forEach((thing) => found.add(thing)));
        });
        return [...found];
    };
}
