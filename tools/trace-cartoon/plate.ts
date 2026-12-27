import { CLIP, SCALE, SOURCE } from './film';
import type { Gray, Grid } from './grid';

const median = (values: number[]): number | undefined =>
    values.sort((a, b) => a - b)[values.length >> 1];

// What lies behind him, taken from the values each pixel has when he is not there.
export function backgroundPlate(clip: Uint8Array): Float32Array {
    const size = SOURCE.width * SOURCE.height;
    const plate = new Float32Array(size);
    for (let k = 0; k < size; k++) {
        const floor = Math.floor(k / SOURCE.width) >= 282;
        const seen: number[] = [];
        for (let frame = 5; frame < CLIP.frames; frame += 4) {
            const value = clip[frame * size + k] ?? 0;
            if (floor ? value > 25 && value < 178 : value > 140 && value < 193) seen.push(value);
        }
        plate[k] = seen.length > 6 ? (median(seen) ?? -1) : -1;
    }
    fillWall(plate);
    return plate;
}

// Where he never steps aside, the wall is taken to be like the rest of its row.
function fillWall(plate: Float32Array): void {
    for (let y = 40; y < 285; y++) {
        const row = plate.subarray(y * SOURCE.width, (y + 1) * SOURCE.width);
        const middle = median([...row].filter((value) => value > 150)) ?? NaN;
        row.forEach((value, x) => {
            if (value < 0) row[x] = middle;
        });
    }
}

// Catmull-Rom between the middle two of four values.
function cubic(a: number, b: number, c: number, d: number, t: number): number {
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

const clamp = (value: number, most: number): number => Math.max(0, Math.min(most, value));

export function upscale(source: ArrayLike<number>, from: Grid, scale: number = SCALE): Gray {
    const [width, height] = [from.width * scale, from.height * scale];
    const wide = new Float32Array(width * from.height);
    const out = new Float32Array(width * height);
    for (let y = 0; y < from.height; y++)
        for (let x = 0; x < width; x++) {
            const at = (x + 0.5) / scale - 0.5;
            const i = Math.floor(at);
            const read = (d: number) => source[y * from.width + clamp(i + d, from.width - 1)] ?? 0;
            wide[y * width + x] = cubic(read(-1), read(0), read(1), read(2), at - i);
        }
    for (let y = 0; y < height; y++) {
        const at = (y + 0.5) / scale - 0.5;
        const i = Math.floor(at);
        for (let x = 0; x < width; x++) {
            const read = (d: number) => wide[clamp(i + d, from.height - 1) * width + x] ?? 0;
            out[y * width + x] = cubic(read(-1), read(0), read(1), read(2), at - i);
        }
    }
    return out;
}
