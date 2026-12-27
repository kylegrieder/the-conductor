export type Spot = readonly [x: number, z: number];
export type QueueLines = ReadonlyMap<string, readonly Spot[]>;

const FINE = 1000;

// Whole thousandths, each less the one before, because small numbers compress best.
export function packQueues(lines: QueueLines): Record<string, number[]> {
    return Object.fromEntries(
        [...lines].map(([id, line]) => {
            let [x, z] = [0, 0];
            const steps = line.flatMap((spot) => {
                const [nextX, nextZ] = [Math.round(spot[0] * FINE), Math.round(spot[1] * FINE)];
                const step = [nextX - x, nextZ - z];
                [x, z] = [nextX, nextZ];
                return step;
            });
            return [id, steps];
        }),
    );
}

export function unpackQueues(packed: Readonly<Record<string, readonly number[]>>): QueueLines {
    return new Map(
        Object.entries(packed).map(([id, steps]) => {
            let [x, z] = [0, 0];
            const line = Array.from({ length: steps.length / 2 }, (_, i): Spot => {
                x += steps[i * 2] ?? 0;
                z += steps[i * 2 + 1] ?? 0;
                return [x / FINE, z / FINE];
            });
            return [id, line];
        }),
    );
}
