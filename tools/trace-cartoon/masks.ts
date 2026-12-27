import { neighbours, type Gray, type Grid, type Mask } from './grid';

// Every pixel within a square of the given reach of the mask.
export function grow(mask: Mask, { width, height }: Grid, reach: number): Uint8Array {
    const across = new Uint8Array(width * height);
    const out = new Uint8Array(width * height);
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++)
            if (mask[y * width + x])
                for (let q = Math.max(0, x - reach); q <= Math.min(width - 1, x + reach); q++)
                    across[y * width + q] = 1;
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++)
            if (across[y * width + x])
                for (let q = Math.max(0, y - reach); q <= Math.min(height - 1, y + reach); q++)
                    out[q * width + x] = 1;
    return out;
}

export function shrink(mask: Mask, grid: Grid, reach: number): Uint8Array {
    const outside = mask.map((value) => 1 - value);
    return grow(outside, grid, reach).map((value) => 1 - value);
}

// Takes away whatever is thinner than twice the reach.
export function open(mask: Mask, grid: Grid, reach: number): Uint8Array {
    return grow(shrink(mask, grid, reach), grid, reach);
}

// Each seed's value creeps outward a step at a time over the pixels that allow it.
export function spread(seed: Mask, allowed: Mask, grid: Grid, steps: number): Uint8Array {
    const out = new Uint8Array(seed);
    let front: number[] = [];
    for (let k = 0; k < out.length; k++) if (out[k]) front.push(k);
    for (let step = 0; step < steps; step++) {
        const next: number[] = [];
        for (const k of front)
            for (const q of neighbours(grid, k))
                if (allowed[q] && !out[q]) {
                    out[q] = out[k] ?? 0;
                    next.push(q);
                }
        front = next;
    }
    return out;
}

export function blur(mask: Mask, { width, height }: Grid, sigma: number): Float32Array {
    const reach = Math.ceil(sigma * 2.5);
    const kernel = Array.from({ length: 2 * reach + 1 }, (_, i) =>
        Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)),
    );
    const sum = kernel.reduce((total, value) => total + value);
    const across = new Float32Array(width * height);
    const out = new Float32Array(width * height);
    for (let y = 0; y < height; y++)
        for (let x = reach; x < width - reach; x++) {
            let total = 0;
            for (let d = -reach; d <= reach; d++)
                total += (kernel[d + reach] ?? 0) * (mask[y * width + x + d] ?? 0);
            across[y * width + x] = total / sum;
        }
    for (let y = reach; y < height - reach; y++)
        for (let x = 0; x < width; x++) {
            let total = 0;
            for (let d = -reach; d <= reach; d++)
                total += (kernel[d + reach] ?? 0) * (across[(y + d) * width + x] ?? 0);
            out[y * width + x] = total / sum;
        }
    return out;
}

type Pick = (a: number, b: number) => number;

// The most or least value in a square about each pixel.
function slide(source: Gray, { width, height }: Grid, reach: number, pick: Pick): Float32Array {
    const across = new Float32Array(width * height);
    const out = new Float32Array(width * height);
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            let value = source[y * width + x] ?? 0;
            for (let d = Math.max(0, x - reach); d <= Math.min(width - 1, x + reach); d++)
                value = pick(value, source[y * width + d] ?? 0);
            across[y * width + x] = value;
        }
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) {
            let value = across[y * width + x] ?? 0;
            for (let d = Math.max(0, y - reach); d <= Math.min(height - 1, y + reach); d++)
                value = pick(value, across[d * width + x] ?? 0);
            out[y * width + x] = value;
        }
    return out;
}

// How much darker each pixel is than what lies on both sides, which finds thin lines in any light.
export function thinness(gray: Gray, grid: Grid): { around: Gray; depth: Gray } {
    const around = slide(slide(gray, grid, 4, Math.max), grid, 4, Math.min);
    return { around, depth: around.map((value, k) => value - (gray[k] ?? 0)) };
}
