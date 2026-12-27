export type Grid = Readonly<{ width: number; height: number }>;
export type Mask = Uint8Array<ArrayBufferLike>;
export type Gray = Float32Array<ArrayBufferLike>;

export function maskOf(grid: Grid, test: (k: number) => unknown): Uint8Array {
    const mask = new Uint8Array(grid.width * grid.height);
    for (let k = 0; k < mask.length; k++) mask[k] = test(k) ? 1 : 0;
    return mask;
}

export function neighbours(grid: Grid, k: number): number[] {
    const x = k % grid.width;
    const found: number[] = [];
    if (x > 0) found.push(k - 1);
    if (x < grid.width - 1) found.push(k + 1);
    if (k >= grid.width) found.push(k - grid.width);
    if (k < grid.width * (grid.height - 1)) found.push(k + grid.width);
    return found;
}
