import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { type Point, unpackReel } from '../page/scene/mickey/reel';

const file = readFileSync('page/scene/mickey/dance.bin');
const drawings = unpackReel(new Uint8Array(file).buffer);
const INK = 0;
// Below his soles, where only his box should be.
const [HIPS, FLOOR] = [215, 375];

function inside(outlines: readonly (readonly Point[])[], x: number, y: number): boolean {
    let within = false;
    for (const line of outlines)
        line.forEach(([ax, ay], i) => {
            const [bx, by] = line[(i + 1) % line.length] ?? [ax, ay];
            if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) within = !within;
        });
    return within;
}

// Outlines within others are holes, so only those round loose pieces of his legs and tail count.
function loose(outlines: readonly (readonly Point[])[]): number {
    return outlines.filter((line) => {
        const [first] = line;
        const others = outlines.filter((other) => other !== line);
        return first && line.every(([, y]) => y > HIPS) && !inside(others, ...first);
    }).length;
}

describe("Mickey's drawings", () => {
    it('hold nothing but him', () => {
        const stray = drawings.flatMap((layers, i) =>
            layers.flat(2).some(([, y]) => y > FLOOR) ? [i] : [],
        );
        expect(stray).toEqual([]);
    });

    it('keep his legs and tail in one piece with him', () => {
        const apart = drawings.flatMap((layers, i) => (loose(layers[INK] ?? []) ? [i] : []));
        expect(apart).toEqual([]);
    });
});
