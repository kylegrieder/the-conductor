type Spot = readonly [x: number, z: number];
export type Round = readonly [x: number, z: number, radius: number];

const CELL = 1;
const STEP = 0.15;
const cellOf = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);

// Tells whether a straight walk stays outside many small circles.
export function keepsOffSpots(rounds: readonly Round[]): (from: Spot, to: Spot) => boolean {
    const filed = new Map<number, Round[]>();
    for (const round of rounds) {
        const [x, z, radius] = round;
        const corners = [-radius, radius].flatMap((dx) =>
            [-radius, radius].map((dz) => cellOf(x + dx, z + dz)),
        );
        for (const cell of new Set(corners)) {
            const list = filed.get(cell);
            if (list) list.push(round);
            else filed.set(cell, [round]);
        }
    }
    return ([x0, z0], [x1, z1]) => {
        const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / STEP));
        for (let i = 0; i <= steps; i++) {
            const [x, z] = [x0 + ((x1 - x0) * i) / steps, z0 + ((z1 - z0) * i) / steps];
            const near = filed.get(cellOf(x, z));
            if (near?.some(([tx, tz, radius]) => Math.hypot(tx - x, tz - z) < radius)) return false;
        }
        return true;
    };
}
