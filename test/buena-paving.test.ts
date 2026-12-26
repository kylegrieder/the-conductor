import { describe, expect, it } from 'vitest';

import { paintEsplanade } from '../page/scene/buena-paving';
import { insideAny } from './sweep';

// Keeps the outline of everything that is filled, because tests have no canvas.
function filledBy(paint: (brush: CanvasRenderingContext2D) => void): readonly number[][] {
    const filled: number[][] = [];
    let outline: number[] = [];
    const known: Record<string, (...at: number[]) => void> = {
        beginPath: () => (outline = []),
        lineTo: (x = 0, z = 0) => outline.push(x, z),
        fill: () => filled.push(outline),
    };
    const brush = new Proxy({} as CanvasRenderingContext2D, {
        get: (_, name) => known[String(name)] ?? (() => undefined),
        set: () => true,
    });
    paint(brush);
    return filled.filter((corners) => corners.length > 4);
}

describe('the paving of the Esplanade', () => {
    const paved = insideAny(filledBy(paintEsplanade));

    it('runs from the gates of one park to the gates of the other', () => {
        const bare = Array.from({ length: 31 }, (_, i) => -10.5 + i * 0.6).flatMap((x) =>
            [-5.1, -4.6, -4, -3.3, -2.5].filter((z) => !paved(x, z)).map((z) => [x, z]),
        );
        expect(bare).toEqual([]);
    });
});
