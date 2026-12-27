import { filmX, filmY, GRID } from './film';
import type { Gray } from './grid';
import { FLAWS, LINES } from './hints';

const BLACK = 18;

function distance(
    [ax, ay, bx, by]: readonly [number, number, number, number],
    x: number,
    y: number,
) {
    const [dx, dy] = [bx - ax, by - ay];
    const along = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1);
    const share = Math.min(Math.max(along, 0), 1);
    return Math.hypot(ax + dx * share - x, ay + dy * share - y);
}

// Mends the few frames whose film is scratched, smeared or worn through.
export function retouch(gray: Gray, plate: Gray, drawing: number): Gray {
    const flaws = FLAWS[drawing] ?? [];
    const lines = LINES[drawing] ?? [];
    if (!flaws.length && !lines.length) return gray;
    const mended = Float32Array.from(gray);
    for (let k = 0; k < GRID.width * GRID.height; k++) {
        const [x, y] = [filmX(k), filmY(k)];
        if (flaws.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1))
            mended[k] = plate[k] ?? 0;
        for (const [ax, ay, bx, by, width] of lines)
            if (distance([ax, ay, bx, by], x, y) < width / 2) mended[k] = BLACK;
    }
    return mended;
}
